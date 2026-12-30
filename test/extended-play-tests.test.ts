import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Character } from "@/types/character";
import type { Weapon } from "@/types/item";
import { addFeat, removeFeat } from "@/utils/feats";
import { makeCharacter, makeFeature } from "./fixtures";
import { rollWeaponDamage } from "@/utils/rolls";
import { applyLevelUp, getLevelUpRequirements } from "@/utils/levelUp";
import { calculateWeaponDamageBonus } from "@/utils/character";
import { LocalCharacterRepository } from "@/storage/localCharacterRepository";

const baseStats = {
	strength: 10,
	dexterity: 10,
	constitution: 10,
	intelligence: 10,
	wisdom: 10,
	charisma: 10,
};

function makeSheetChar(overrides: Partial<Character> = {}): Character {
	return makeCharacter({
		name: "Test",
		level: 4,
		classes: [{ class: "Fighter", level: 4 }],
		baseStats: { ...baseStats },
		hitPoints: { current: 20, max: 24, temporary: 0 },
		...overrides,
	});
}

describe("Feat key backward compatibility", () => {
	it("adds duplicate repeatable feats under deterministic suffixed keys", () => {
		const char = makeSheetChar();
		const first = addFeat(char, "Ability Score Improvement", {
			dexterity: 2,
		});
		const second = addFeat(first, "Ability Score Improvement", {
			strength: 2,
		});
		expect(second.feats?.["Ability Score Improvement"]?.name).toBe(
			"Ability Score Improvement",
		);
		expect(second.feats?.["Ability Score Improvement (2)"]?.name).toBe(
			"Ability Score Improvement",
		);
	});

	it("removes a suffixed feat without touching the legacy base key", () => {
		const char = makeSheetChar();
		const first = addFeat(char, "Skilled");
		const second = addFeat(first, "Skilled");
		const afterRemove = removeFeat(second, "Skilled (2)");
		expect(afterRemove.feats?.["Skilled"]?.name).toBe("Skilled");
		expect(afterRemove.feats?.["Skilled (2)"]).toBeUndefined();
	});

	it("records and reverses ability picks from legacy feat keys", () => {
		const char = makeSheetChar();
		const next = addFeat(char, "Ability Score Improvement", {
			constitution: 1,
			wisdom: 1,
		});
		expect(next.baseStats.constitution).toBe(11);
		expect(
			(
				next.feats?.["Ability Score Improvement"]?.metadata as {
					appliedAbilityIncreases?: Record<string, number>;
				}
			)?.appliedAbilityIncreases,
		).toEqual({ constitution: 1, wisdom: 1 });

		const afterRemove = removeFeat(next, "Ability Score Improvement");
		expect(afterRemove.baseStats.constitution).toBe(10);
		expect(afterRemove.baseStats.wisdom).toBe(10);
	});

	it("removes legacy feat keys that lack metadata", () => {
		const char = makeSheetChar({
			feats: { "Actor Score Improvement": makeFeature("Actor Score Improvement") },
		});
		const afterRemove = removeFeat(char, "Actor Score Improvement");
		expect(afterRemove.baseStats).toEqual(baseStats);
		expect(afterRemove.feats?.["Actor Score Improvement"]).toBeUndefined();
	});
});

describe("Storage layer environment safety", () => {
	const originalLocalStorage = globalThis.localStorage;

	beforeEach(() => {
		// @ts-expect-error - test injects minimal Storage mock
		globalThis.localStorage = {
			getItem: vi.fn(),
			setItem: vi.fn(),
			clear: vi.fn(),
			removeItem: vi.fn(),
		};
	});

	afterEach(() => {
		vi.restoreAllMocks();
		globalThis.localStorage = originalLocalStorage;
	});

	it("treats an undefined stored value as empty storage", async () => {
		const repo = new LocalCharacterRepository(globalThis.localStorage);
		const record = await repo.create("test-actor", makeSheetChar());
		expect(record.ownerId).toBe("test-actor");
		expect(typeof record.id).toBe("string");
	});

	it("throws synchronously when constructed without localStorage", () => {
		const repo = new LocalCharacterRepository(
			null as unknown as Storage,
		);
		expect(() => repo.create("test-actor", makeSheetChar())).toThrow(
			"localStorage is not available in this environment",
		);
	});
});

describe("Weapon damage rolling", () => {
	function makeWeapon(
		name: string,
		attackType: "melee" | "ranged",
		diceCount: number,
		diceValue: number,
	): Weapon {
		return {
			name,
			attackType,
			rarity: "None",
			damage: { diceCount, diceValue },
			properties: new Set(),
		} as unknown as Weapon;
	}

	it("uses STR for melee and DEX for ranged", () => {
		const strong = makeSheetChar({
			baseStats: { ...baseStats, strength: 16 },
		});
		expect(
			rollWeaponDamage(strong, makeWeapon("Longsword", "melee", 1, 8)),
		).toMatchObject({ kind: "damage", label: "Longsword Damage", modifier: 3 });

		const dextrous = makeSheetChar({
			baseStats: { ...baseStats, dexterity: 16 },
		});
		expect(
			rollWeaponDamage(dextrous, makeWeapon("Shortbow", "ranged", 1, 6)),
		).toMatchObject({ kind: "damage", label: "Shortbow Damage", modifier: 3 });
	});

	it("supports versatile and additional damage dice", () => {
		const character = makeSheetChar({
			baseStats: { ...baseStats, strength: 16 },
		});
		const weapon = {
			...makeWeapon("Quarterstaff", "melee", 1, 6),
			versatileDamage: { diceCount: 1, diceValue: 8 },
			additionalDamages: [{ diceCount: 2, diceValue: 6, type: "fire" }],
		} as Weapon;
		const base = rollWeaponDamage(character, weapon);
		expect(base.dice).toHaveLength(3);
		const versatile = rollWeaponDamage(character, weapon, Math.random, {
			versatile: true,
		});
		expect(versatile.dice).toHaveLength(3);
	});
});

describe("Multiclass compatibility", () => {
	it("getLevelUpRequirements derives next level from the primary class entry", () => {
		const char = makeSheetChar({
			level: 1,
			classes: [
				{ class: "Fighter", level: 3 },
				{ class: "Rogue", level: 2 },
			],
		});
		const requirements = getLevelUpRequirements(char);
		expect(requirements.newLevel).toBe(4);
		expect(requirements.className).toBe("Fighter");
		expect(requirements.expertiseAvailable).toBe(false);
	});

	it("applyLevelUp updates only the primary class and tolerates missing hitPoints", () => {
		const char = makeCharacter({
			name: "Multiclass",
			level: 1,
			baseStats: { ...baseStats },
			classes: [
				{ class: "Fighter", level: 3, subclass: "Battle Master" },
				{ class: "Rogue", level: 2 },
			],
		});
		const next = applyLevelUp(char, {
			newLevel: 4,
			hpMode: "average",
			asiOrFeat: false,
			subclassAvailable: false,
			expertiseAvailable: false,
			spellAvailable: false,
			hpOptions: ["average", "rolled"],
		});
		expect(next.classes[0].level).toBe(4);
		expect(next.classes[1].level).toBe(2);
		expect(next.classes[0].subclass).toBe("Battle Master");
		expect(next.classes[1].subclass).toBeUndefined();
		expect(next.level).toBe(6);
	});

	it("calculateWeaponDamageBonus does not depend on class level", () => {
		const char = makeSheetChar({
			baseStats: { ...baseStats },
			classes: [
				{ class: "Fighter", level: 5 },
				{ class: "Rogue", level: 3 },
			],
		});
		const weapon = {
			name: "Longsword",
			attackType: "melee" as const,
			damage: { diceCount: 1, diceValue: 8 },
			properties: { has: (prop: string) => prop === "Finesse" },
		} as unknown as Weapon;
		expect(calculateWeaponDamageBonus(weapon, char)).toBe(0);
	});
});

describe("Level-up rules", () => {
	it("requires subclass choice, applies HP/hit die, and applies CON ASI at new level", () => {
		const rogue = makeSheetChar({
			level: 3,
			classes: [{ class: "Rogue", level: 3, subclass: "Assassin" }],
			hitPoints: { current: 20, max: 20, temporary: 0 },
			hitDice: { d8: { total: 3, used: 1 } },
		});
		const requirements = getLevelUpRequirements(rogue);
		expect(requirements.requiresAsiOrFeat).toBe(true);
		expect(() =>
			applyLevelUp(rogue, { hp: { mode: "average" } }),
		).toThrow(/ability score improvement|feat/i);

		const next = applyLevelUp(rogue, {
			hp: { mode: "average" },
			asiOrFeat: {
				featName: "Ability Score Improvement",
				abilityPicks: { constitution: 2 },
			},
		});
		// Average d8 (5) + CON 0, then +1 CON mod * 4 levels = +9 total.
		expect(next.hitPoints).toEqual({ current: 29, max: 29, temporary: 0 });
		expect(next.hitDice.d8).toEqual({ total: 4, used: 1 });
		expect(next.feats?.["Ability Score Improvement"]?.name).toBe(
			"Ability Score Improvement",
		);
		expect(next.features?.["Ability Score Improvement"]).toBeDefined();
	});

	it("requires a subclass at Rogue 3 and rejects rolled out-of-range dice", () => {
		const rogue = makeSheetChar({
			level: 2,
			classes: [{ class: "Rogue", level: 2 }],
		});
		expect(() =>
			applyLevelUp(rogue, { hp: { mode: "average" } }),
		).toThrow(/subclass/i);
		const requirements = getLevelUpRequirements(rogue);
		const subclass = requirements.subclassOptions[0];
		expect(subclass).toBeTruthy();
		expect(() =>
			applyLevelUp(rogue, {
				hp: { mode: "rolled", dieRoll: 0 },
				subclass,
			}),
		).toThrow(/hit die/i);
		const next = applyLevelUp(rogue, {
			hp: { mode: "rolled", dieRoll: 8 },
			subclass,
		});
		expect(next.classes[0].subclass).toBe(subclass);
		expect(next.classes[0].level).toBe(3);
	});
});
