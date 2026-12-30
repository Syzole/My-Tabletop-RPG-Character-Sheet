import { describe, expect, it } from "vitest";
import { createSorcererSpellcasting } from "@/classes/sorcerer";
import type { Character } from "@/types/character";
import type { Stats } from "@/types/stats";
import { defaultSkills } from "@/types/skills";
import { applyLevelUp, getLevelUpRequirements } from "@/utils/levelUp";
import { makeCharacter, makeFeature } from "./fixtures";

const stats = (constitution: number): Stats => ({
	strength: 10,
	dexterity: 14,
	constitution,
	intelligence: 10,
	wisdom: 10,
	charisma: 10,
});

function skilledCharacter(overrides: Partial<Character> = {}): Character {
	const skills = structuredClone(defaultSkills);
	skills.stealth.proficient = "proficient";
	skills.perception.proficient = "proficient";
	return makeCharacter({
		name: "Rogue",
		level: 1,
		classes: [{ class: "Rogue", level: 1 }],
		baseStats: stats(10),
		skills,
		hitPoints: { current: 10, max: 10, temporary: 0 },
		hitDice: { d8: { total: 1, used: 0 } },
		...overrides,
	});
}

describe("getLevelUpRequirements", () => {
	it("requires a Rogue subclass at level 3 and an ASI at level 4", () => {
		const rogue2 = skilledCharacter({
			level: 2,
			classes: [{ class: "Rogue", level: 2 }],
		});
		const req2 = getLevelUpRequirements(rogue2);
		expect(req2.nextLevel).toBe(3);
		expect(req2.subclassOptions).toEqual(
			expect.arrayContaining(["Assassin", "Thief"]),
		);

		const rogue3 = skilledCharacter({
			level: 3,
			classes: [{ class: "Rogue", level: 3, subclass: "Assassin" }],
			features: {},
		});
		expect(getLevelUpRequirements(rogue3).requiresAsiOrFeat).toBe(true);
	});

	it("lists Expertise candidates at Rogue 6 excluding already chosen picks", () => {
		const rogue5 = skilledCharacter({
			level: 5,
			classes: [{ class: "Rogue", level: 5, subclass: "Assassin" }],
			features: {
				ExistingExpertise: makeFeature("Expertise", {
					selection: new Set(["stealth"]),
				}),
			},
			proficiencies: {
				armor: new Set(),
				weapons: new Set(),
				tools: new Set(["thieves' tools"]),
				languages: new Set(),
			},
		});
		const req = getLevelUpRequirements(rogue5);

		expect(req.expertiseRequired).toBe(true);
		expect(req.expertiseCandidates).toEqual(
			expect.arrayContaining(["perception", "thieves' tools"]),
		);
		expect(req.expertiseCandidates).not.toContain("stealth");
	});

	it("returns a Sorcerer spell pool with current level-1 spells", () => {
		const spellcasting = createSorcererSpellcasting(1, {
			cantrips: ["Fire Bolt"],
			leveled: ["Shield"],
		});
		const sorcerer = makeCharacter({
			level: 1,
			classes: [
				{ class: "Sorcerer", level: 1, subclass: "Draconic Bloodline" },
			],
			spellcasting,
		});
		const req = getLevelUpRequirements(sorcerer);

		expect(req.spellPool?.currentCantrips).toEqual(["Fire Bolt"]);
		expect(req.spellPool?.currentLeveled).toEqual(["Shield"]);
		expect(req.spellPool?.cantrips["Fire Bolt"]).toBeDefined();
	});

	it("rejects characters with no class or at maximum level", () => {
		expect(() =>
			getLevelUpRequirements(makeCharacter({ classes: [] })),
		).toThrow("Character has no class");
		expect(() =>
			getLevelUpRequirements(
				skilledCharacter({
					level: 20,
					classes: [{ class: "Rogue", level: 20, subclass: "Assassin" }],
				}),
			),
		).toThrow("already at maximum level");
	});
});

describe("applyLevelUp", () => {
	it("applies average HP, hit dice, and unlocked features", () => {
		const original = skilledCharacter({ baseStats: stats(14) });
		const next = applyLevelUp(original, { hp: { mode: "average" } });

		expect(next.level).toBe(2);
		expect(next.classes[0].level).toBe(2);
		expect(next.hitPoints).toEqual({ current: 17, max: 17, temporary: 0 });
		expect(next.hitDice.d8).toEqual({ total: 2, used: 0 });
		expect(next.features?.["Cunning Action"]).toBeDefined();
		expect(original.hitPoints.max).toBe(10);
	});

	it("validates rolled HP and enforces a minimum gain of 1", () => {
		const original = skilledCharacter({ baseStats: stats(14) });
		expect(() =>
			applyLevelUp(original, { hp: { mode: "rolled", dieRoll: 0 } }),
		).toThrow("Hit die roll must be an integer between 1 and 8");
		expect(() =>
			applyLevelUp(original, { hp: { mode: "rolled", dieRoll: 9 } }),
		).toThrow("Hit die roll must be an integer between 1 and 8");

		const rolled = applyLevelUp(original, {
			hp: { mode: "rolled", dieRoll: 8 },
		});
		expect(rolled.hitPoints.max).toBe(20);

		const fragile = skilledCharacter({ baseStats: stats(1) });
		const minimum = applyLevelUp(fragile, {
			hp: { mode: "rolled", dieRoll: 1 },
		});
		expect(minimum.hitPoints.max).toBe(11);
	});

	it("requires a valid subclass choice at Rogue 3", () => {
		const rogue2 = skilledCharacter({
			level: 2,
			classes: [{ class: "Rogue", level: 2 }],
		});
		expect(() => applyLevelUp(rogue2, { hp: { mode: "average" } })).toThrow(
			"Rogue requires a subclass choice at level 3",
		);
		expect(() =>
			applyLevelUp(rogue2, {
				hp: { mode: "average" },
				subclass: "Not a subclass",
			}),
		).toThrow("Unknown subclass");

		const next = applyLevelUp(rogue2, {
			hp: { mode: "average" },
			subclass: "Assassin",
		});
		expect(next.classes[0].subclass).toBe("Assassin");
		expect(next.features?.["Assassin"]).toBeDefined();
	});

	it("requires and applies an ASI or feat at Rogue 4", () => {
		const rogue3 = skilledCharacter({
			level: 3,
			classes: [{ class: "Rogue", level: 3, subclass: "Assassin" }],
			hitPoints: { current: 20, max: 20, temporary: 0 },
			hitDice: { d8: { total: 3, used: 1 } },
			features: {},
		});
		expect(() => applyLevelUp(rogue3, { hp: { mode: "average" } })).toThrow(
			"Ability score improvement or feat is required at this level",
		);
		expect(() =>
			applyLevelUp(skilledCharacter(), {
				hp: { mode: "average" },
				asiOrFeat: { featName: "Alert" },
			}),
		).toThrow("No ability score improvement is available at this level");

		const next = applyLevelUp(rogue3, {
			hp: { mode: "average" },
			asiOrFeat: {
				featName: "Ability Score Improvement",
				abilityPicks: { constitution: 2 },
			},
		});
		expect(next.baseStats.constitution).toBe(12);
		expect(next.feats?.["Ability Score Improvement"]).toBeDefined();
		expect(next.hitPoints.max).toBe(29);
		expect(next.hitDice.d8.used).toBe(1);
	});

	it("requires and applies valid Expertise picks at Rogue 6", () => {
		const rogue5 = skilledCharacter({
			level: 5,
			classes: [{ class: "Rogue", level: 5, subclass: "Assassin" }],
			features: {
				ExistingExpertise: makeFeature("Expertise", {
					selection: new Set(["stealth"]),
				}),
			},
			proficiencies: {
				armor: new Set(),
				weapons: new Set(),
				tools: new Set(["thieves' tools"]),
				languages: new Set(),
			},
		});
		expect(() => applyLevelUp(rogue5, { hp: { mode: "average" } })).toThrow(
			"Exactly two expertise choices are required",
		);
		expect(() =>
			applyLevelUp(rogue5, {
				hp: { mode: "average" },
				expertise: ["perception", "perception"],
			}),
		).toThrow("Expertise choices must be distinct");
		expect(() =>
			applyLevelUp(rogue5, {
				hp: { mode: "average" },
				expertise: ["perception", "stealth"],
			}),
		).toThrow("Invalid expertise choice: stealth");

		const next = applyLevelUp(rogue5, {
			hp: { mode: "average" },
			expertise: ["perception", "thieves' tools"],
		});
		expect(next.skills.perception.proficient).toBe("expertise");
		expect(next.skills.stealth.proficient).toBe("proficient");
		const newExpertise = Object.values(next.features ?? {}).find(
			(feature) =>
				feature.name === "Expertise" && feature.unlocksAtLevel === 6,
		);
		expect(newExpertise?.selection).toEqual(
			new Set(["perception", "thieves' tools"]),
		);
	});

	it("updates Sorcerer spells and slots while preserving used slots", () => {
		const spellcasting = createSorcererSpellcasting(1, {
			cantrips: ["Fire Bolt", "Light"],
			leveled: ["Shield", "Magic Missile"],
		});
		spellcasting.leveledSlots = { 1: { used: 1, max: 2 } };
		const sorcerer = makeCharacter({
			level: 1,
			classes: [
				{ class: "Sorcerer", level: 1, subclass: "Draconic Bloodline" },
			],
			spellcasting,
		});

		expect(() =>
			applyLevelUp(sorcerer, {
				hp: { mode: "average" },
				spells: { cantrips: ["Fire Bolt", "Fire Bolt"], leveled: [] },
			}),
		).toThrow("Spell selection contains duplicate spells");
		expect(() =>
			applyLevelUp(sorcerer, {
				hp: { mode: "average" },
				spells: { cantrips: ["Not A Spell"], leveled: [] },
			}),
		).toThrow("Unknown Sorcerer cantrip");
		expect(() =>
			applyLevelUp(sorcerer, {
				hp: { mode: "average" },
				spells: { cantrips: [], leveled: ["Not A Spell"] },
			}),
		).toThrow("Unknown Sorcerer spell");
		expect(() =>
			applyLevelUp(skilledCharacter(), {
				hp: { mode: "average" },
				spells: { cantrips: [], leveled: [] },
			}),
		).toThrow("Only Sorcerer has level-up spell choices");

		const next = applyLevelUp(sorcerer, {
			hp: { mode: "average" },
			spells: {
				cantrips: ["Fire Bolt", "Light", "Mending"],
				leveled: ["Burning Hands", "Magic Missile"],
			},
		});
		expect(Object.keys(next.spellcasting!.spells).sort()).toEqual([
			"Burning Hands",
			"Fire Bolt",
			"Light",
			"Magic Missile",
			"Mending",
		]);
		expect(next.spellcasting!.leveledSlots?.[1]).toEqual({
			used: 1,
			max: 3,
		});
		expect(sorcerer.spellcasting!.spells.Shield).toBeDefined();
	});
});
