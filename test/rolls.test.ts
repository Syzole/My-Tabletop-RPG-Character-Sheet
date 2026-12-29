import { describe, expect, it } from "vitest";
import { makeCharacter, makeFeature } from "./fixtures";
import type { Weapon } from "@/types/item";
import { SpellLevel, type Spell } from "@/types/spell";
import { statName } from "@/types/stats";
import { defaultSkills } from "@/types/skills";
import { WeaponCategories, Weapons, WeaponProperties } from "@/types/weapon";
import { calculateWeaponDamageBonus } from "@/utils/character";
import { calculateSavingThrow, isSavingThrowProficient } from "@/utils/savingThrows";
import {
	applyLucky,
	rollAttack,
	rollFeatureDamage,
	rollSavingThrow,
	rollSkillCheck,
	rollSpellAttack,
	rollSpellDamage,
	rollWeaponDamage,
} from "@/utils/rolls";

function sequenceRng(...values: number[]) {
	let index = 0;
	return () => {
		if (index >= values.length) throw new Error("RNG exhausted");
		return values[index++];
	};
}

const baseStats = {
	strength: 16,
	dexterity: 14,
	constitution: 12,
	intelligence: 10,
	wisdom: 14,
	charisma: 16,
};

const savingThrows = {
	strength: "none" as const,
	dexterity: "none" as const,
	constitution: "none" as const,
	intelligence: "none" as const,
	wisdom: "none" as const,
	charisma: "none" as const,
};

function makeRollCharacter(overrides: Parameters<typeof makeCharacter>[0] = {}) {
	return makeCharacter({
		level: 5,
		baseStats,
		savingThrows,
		skills: {
			...structuredClone(defaultSkills),
			stealth: { stat: "dexterity", proficient: "proficient" },
			acrobatics: { stat: "dexterity", proficient: "expertise" },
		},
		...overrides,
	});
}

function makeWeapon(overrides: Partial<Weapon> = {}): Weapon {
	return {
		name: "Longsword",
		rarity: "None",
		damage: { diceCount: 1, diceValue: 8, type: "slashing" },
		attackType: "melee",
		weaponType: Weapons.Longsword,
		category: WeaponCategories.Martial,
		...overrides,
	} as Weapon;
}

const fireBolt = {
	name: "Fire Bolt",
	level: SpellLevel.Cantrip,
	damage: { diceCount: 1, diceValue: 10, type: "fire" },
	scaling: {
		mode: "characterLevel",
		baseLevel: 0,
		damageByLevel: {
			1: { diceCount: 1, diceValue: 10 },
			5: { diceCount: 2, diceValue: 10 },
			11: { diceCount: 3, diceValue: 10 },
			17: { diceCount: 4, diceValue: 10 },
		},
		maxLevel: 17,
	},
} as unknown as Spell;

const chromaticOrb = {
	name: "Chromatic Orb",
	level: SpellLevel.First,
	damage: { diceCount: 3, diceValue: 8, type: "acid" },
	scaling: {
		mode: "slot",
		baseLevel: 1,
		diceBySlot: { diceCount: 1, diceValue: 8 },
	},
} as unknown as Spell;

const shield = { name: "Shield", level: SpellLevel.First } as unknown as Spell;

function makeCaster(overrides: Parameters<typeof makeCharacter>[0] = {}) {
	return makeRollCharacter({
		spellcasting: {
			spells: {
				"Fire Bolt": { spell: fireBolt, source: "Feat", ability: statName.Charisma },
				"Chromatic Orb": {
					spell: chromaticOrb,
					source: "Feat",
					ability: statName.Charisma,
				},
				Shield: { spell: shield, source: "Feat", ability: statName.Charisma },
			},
		},
		...overrides,
	});
}

describe("rollSkillCheck", () => {
	it("rolls a d20 plus the skill modifier and flags natural 1/20", () => {
		const character = makeRollCharacter();
		const snapshot = structuredClone(character);

		const normal = rollSkillCheck(character, "stealth", () => 0.2);
		expect(normal).toEqual({
			kind: "d20",
			label: "Stealth",
			dice: [5],
			modifier: 5,
			total: 10,
			natural: 5,
			flags: [],
		});

		const natOne = rollSkillCheck(character, "stealth", () => 0);
		expect(natOne.natural).toBe(1);
		expect(natOne.total).toBe(6);
		expect(natOne.flags).toEqual(["Natural 1"]);

		const natTwenty = rollSkillCheck(character, "stealth", () => 0.999999);
		expect(natTwenty.natural).toBe(20);
		expect(natTwenty.total).toBe(25);
		expect(natTwenty.flags).toEqual(["Natural 20"]);

		expect(character).toEqual(snapshot);
	});

	it("applies Reliable Talent only to proficient/expertise skills with the unlocked feature", () => {
		const reliableTalent = {
			"Reliable Talent (Rogue)": makeFeature("Reliable Talent", {
				unlocksAtLevel: 7,
			}),
		};
		const unlocked = makeRollCharacter({ level: 7, features: reliableTalent });

		const proficient = rollSkillCheck(unlocked, "stealth", () => 0.2);
		expect(proficient.total).toBe(15);
		expect(proficient.natural).toBe(5);
		expect(proficient.dice).toEqual([5]);
		expect(proficient.flags).toEqual(["Reliable Talent"]);

		const expertise = rollSkillCheck(unlocked, "acrobatics", () => 0.2);
		expect(expertise.total).toBe(18);
		expect(expertise.natural).toBe(5);
		expect(expertise.flags).toEqual(["Reliable Talent"]);

		const untrained = rollSkillCheck(unlocked, "perception", () => 0.2);
		expect(untrained.total).toBe(7);
		expect(untrained.flags).toEqual([]);

		const halfProficient = makeRollCharacter({
			level: 7,
			features: reliableTalent,
			skills: {
				...structuredClone(defaultSkills),
				athletics: { stat: "strength", proficient: "halfProficient" },
			},
		});
		expect(rollSkillCheck(halfProficient, "athletics", () => 0.2).total).toBe(9);

		const locked = makeRollCharacter({ level: 6, features: reliableTalent });
		const lockedRoll = rollSkillCheck(locked, "stealth", () => 0.2);
		expect(lockedRoll.total).toBe(10);
		expect(lockedRoll.flags).toEqual([]);

		const withoutFeature = rollSkillCheck(makeRollCharacter(), "stealth", () => 0.2);
		expect(withoutFeature.total).toBe(10);
		expect(withoutFeature.flags).toEqual([]);
	});

	it("does not adjust a high roll but still marks Reliable Talent eligibility", () => {
		const unlocked = makeRollCharacter({
			level: 7,
			features: { "Reliable Talent": makeFeature("Reliable Talent") },
		});
		const roll = rollSkillCheck(unlocked, "stealth", () => 0.5);
		expect(roll.natural).toBe(11);
		expect(roll.total).toBe(16);
		expect(roll.flags).toEqual(["Reliable Talent"]);
	});
});

describe("saving throws and Slippery Mind", () => {
	it("treats Wisdom saves as proficient when Slippery Mind is unlocked without mutating the character", () => {
		const slipperyMind = {
			"Slippery Mind (Rogue)": makeFeature("Slippery Mind", { unlocksAtLevel: 15 }),
		};
		const character = makeRollCharacter({ level: 15, features: slipperyMind });
		const snapshot = structuredClone(character);

		expect(isSavingThrowProficient(character, "wisdom")).toBe(true);
		expect(isSavingThrowProficient(character, "strength")).toBe(false);
		expect(calculateSavingThrow(character, "wisdom")).toBe(7);
		expect(character.savingThrows).toEqual(snapshot.savingThrows);

		const plain = makeRollCharacter({ level: 15 });
		expect(isSavingThrowProficient(plain, "wisdom")).toBe(false);
		expect(calculateSavingThrow(plain, "wisdom")).toBe(2);

		const locked = makeRollCharacter({ level: 14, features: slipperyMind });
		expect(isSavingThrowProficient(locked, "wisdom")).toBe(false);
		expect(calculateSavingThrow(locked, "wisdom")).toBe(2);

		const proficient = makeRollCharacter({
			savingThrows: { ...savingThrows, dexterity: "proficient" },
		});
		expect(isSavingThrowProficient(proficient, "dexterity")).toBe(true);
		expect(calculateSavingThrow(proficient, "dexterity")).toBe(5);
		expect(character).toEqual(snapshot);
	});

	it("rolls saving throws with Slippery Mind modifier and flag", () => {
		const character = makeRollCharacter({
			level: 15,
			features: { "Slippery Mind": makeFeature("Slippery Mind") },
		});
		const roll = rollSavingThrow(character, "wisdom", () => 0.5);

		expect(roll).toEqual({
			kind: "d20",
			label: "Wisdom Saving Throw",
			dice: [11],
			modifier: 7,
			total: 18,
			natural: 11,
			flags: ["Slippery Mind"],
		});

		const dexRoll = rollSavingThrow(character, "dexterity", () => 0.5);
		expect(dexRoll.modifier).toBe(2);
		expect(dexRoll.flags).toEqual([]);

		const natOne = rollSavingThrow(character, "wisdom", () => 0);
		expect(natOne.flags).toEqual(["Natural 1", "Slippery Mind"]);
	});
});

describe("weapons", () => {
	it("calculates weapon damage bonus with the attack ability rules and fixed value", () => {
		const strong = makeRollCharacter();
		expect(calculateWeaponDamageBonus(makeWeapon(), strong)).toBe(3);

		expect(
			calculateWeaponDamageBonus(
				makeWeapon({ damage: { diceCount: 1, diceValue: 8, type: "slashing", fixedValue: 2 } }),
				strong,
			),
		).toBe(5);

		const finesse = makeWeapon({
			properties: new Set([WeaponProperties.Finesse]),
		});
		const dexy = makeRollCharacter({
			baseStats: { ...baseStats, strength: 10, dexterity: 18 },
		});
		expect(calculateWeaponDamageBonus(finesse, dexy)).toBe(4);
		expect(calculateWeaponDamageBonus(finesse, strong)).toBe(3);
		const maxStrDex = makeRollCharacter({
			baseStats: { ...baseStats, strength: 18, dexterity: 10 },
		});
		expect(calculateWeaponDamageBonus(finesse, maxStrDex)).toBe(4);

		const shortbow = makeWeapon({
			name: "Shortbow",
			weaponType: Weapons.Shortbow,
			category: WeaponCategories.Simple,
			attackType: "ranged",
			damage: { diceCount: 1, diceValue: 6, type: "piercing", fixedValue: 1 },
		});
		expect(calculateWeaponDamageBonus(shortbow, strong)).toBe(3);
	});

	it("rolls weapon attacks using calculateAttackBonus", () => {
		const character = makeRollCharacter({
			proficiencies: {
				armor: new Set(),
				weapons: new Set([Weapons.Longsword]),
				tools: new Set(),
				languages: new Set(),
			},
		});
		const weapon = makeWeapon();
		const snapshotCharacter = structuredClone(character);
		const snapshotWeapon = structuredClone(weapon);

		expect(rollAttack(character, weapon, () => 0.5)).toEqual({
			kind: "d20",
			label: "Longsword",
			dice: [11],
			modifier: 6,
			total: 17,
			natural: 11,
			flags: [],
		});

		const natTwenty = rollAttack(character, weapon, () => 0.999999);
		expect(natTwenty.total).toBe(26);
		expect(natTwenty.flags).toEqual(["Natural 20"]);

		expect(character).toEqual(snapshotCharacter);
		expect(weapon).toEqual(snapshotWeapon);
	});

	it("rolls weapon damage dice plus ability and fixed modifiers", () => {
		const character = makeRollCharacter();
		const weapon = makeWeapon({
			damage: {
				diceCount: 2,
				diceValue: 6,
				type: "slashing",
				fixedValue: 1,
			},
		});
		const snapshotCharacter = structuredClone(character);
		const snapshotWeapon = structuredClone(weapon);

		const roll = rollWeaponDamage(character, weapon, sequenceRng(0, 0.5));
		expect(roll).toEqual({
			kind: "damage",
			label: "Longsword Damage",
			dice: [1, 4],
			modifier: 4,
			total: 9,
			flags: [],
		});
		expect(roll.natural).toBeUndefined();
		expect(character).toEqual(snapshotCharacter);
		expect(weapon).toEqual(snapshotWeapon);
	});
});

describe("spells", () => {
	it("rolls spell attacks using calculateSpellAttackBonus", () => {
		const character = makeCaster();
		const snapshot = structuredClone(character);

		expect(rollSpellAttack(character, "Fire Bolt", () => 0.5)).toEqual({
			kind: "d20",
			label: "Fire Bolt",
			dice: [11],
			modifier: 6,
			total: 17,
			natural: 11,
			flags: [],
		});
		expect(rollSpellAttack(character, "Fire Bolt", () => 0).flags).toEqual(["Natural 1"]);
		expect(character).toEqual(snapshot);
	});

	it("rolls spell damage with cantrip character-level and slot upcast scaling", () => {
		const character = makeCaster();
		const snapshot = structuredClone(character);

		const cantrip = rollSpellDamage(character, "Fire Bolt", 0, sequenceRng(0, 0.5));
		expect(cantrip).toEqual({
			kind: "damage",
			label: "Fire Bolt Damage",
			dice: [1, 6],
			modifier: 0,
			total: 7,
			flags: [],
		});

		const levelOne = makeCaster({ level: 1 });
		expect(
			rollSpellDamage(levelOne, "Fire Bolt", 0, sequenceRng(0)).dice,
		).toEqual([1]);

		const levelTwenty = makeCaster({ level: 20 });
		expect(
			rollSpellDamage(levelTwenty, "Fire Bolt", 0, sequenceRng(0, 0, 0, 0)).dice,
		).toHaveLength(4);

		const firstLevel = rollSpellDamage(character, "Chromatic Orb", 1, sequenceRng(0, 0, 0));
		expect(firstLevel.dice).toEqual([1, 1, 1]);
		expect(firstLevel.total).toBe(3);

		const upcast = rollSpellDamage(character, "Chromatic Orb", 3, sequenceRng(0, 0, 0, 0, 0));
		expect(upcast.dice).toEqual([1, 1, 1, 1, 1]);
		expect(upcast.total).toBe(5);
		expect(character).toEqual(snapshot);
	});

	it("throws for missing spells or spells without damage", () => {
		const character = makeCaster();
		expect(() => rollSpellDamage(character, "Missing", 1)).toThrow();
		expect(() => rollSpellDamage(character, "Shield", 1)).toThrow();
	});
});

describe("rollFeatureDamage", () => {
	it("rolls feature damage dice", () => {
		const feature = makeFeature("Sneak Attack", {
			damage: { diceCount: 2, diceValue: 6, type: "slashing" },
		});
		const snapshot = structuredClone(feature);

		expect(rollFeatureDamage(feature, sequenceRng(0, 0.5))).toEqual({
			kind: "feature",
			label: "Sneak Attack",
			dice: [1, 4],
			modifier: 0,
			total: 5,
			flags: [],
		});
		expect(feature).toEqual(snapshot);
	});

	it("throws when the feature has no damage data", () => {
		expect(() => rollFeatureDamage(makeFeature("Alert"))).toThrow();
	});
});

describe("applyLucky", () => {
	it("rolls an extra d20, takes the higher die, logs both, and does not mutate the original", () => {
		const character = makeRollCharacter();
		const original = rollSkillCheck(character, "stealth", () => 0.2);
		const snapshot = structuredClone(original);

		const lucky = applyLucky(original, () => 0.7);
		expect(lucky).toEqual({
			kind: "d20",
			label: "Stealth",
			dice: [5, 15],
			modifier: 5,
			total: 20,
			natural: 15,
			flags: ["Lucky"],
		});
		expect(original).toEqual(snapshot);
		expect(lucky).not.toBe(original);
		expect(lucky.dice).not.toBe(original.dice);
		expect(lucky.flags).not.toBe(original.flags);
	});

	it("keeps the original when it is higher and updates natural flags for the chosen die", () => {
		const character = makeRollCharacter();
		const high = rollSkillCheck(character, "stealth", () => 0.85);
		const kept = applyLucky(high, () => 0.1);
		expect(kept.dice).toEqual([18, 3]);
		expect(kept.natural).toBe(18);
		expect(kept.total).toBe(high.total);
		expect(kept.flags).toEqual(["Lucky"]);

		const naturalTwenty = rollSkillCheck(character, "stealth", () => 0.999999);
		const keptTwenty = applyLucky(naturalTwenty, () => 0);
		expect(keptTwenty.flags).toEqual(["Natural 20", "Lucky"]);
		expect(keptTwenty.total).toBe(25);

		const naturalOne = rollSkillCheck(character, "stealth", () => 0);
		const turned = applyLucky(naturalOne, () => 0.5);
		expect(turned.dice).toEqual([1, 11]);
		expect(turned.natural).toBe(11);
		expect(turned.total).toBe(16);
		expect(turned.flags).toEqual(["Lucky"]);
	});

	it("respects Reliable Talent when comparing dice", () => {
		const character = makeRollCharacter({
			level: 7,
			features: { "Reliable Talent": makeFeature("Reliable Talent") },
		});
		const original = rollSkillCheck(character, "stealth", () => 0.2);
		expect(original.total).toBe(15);
		expect(original.flags).toEqual(["Reliable Talent"]);

		const extraLow = applyLucky(original, () => 0.4);
		expect(extraLow.dice).toEqual([5, 9]);
		expect(extraLow.natural).toBe(5);
		expect(extraLow.total).toBe(15);
		expect(extraLow.flags).toEqual(["Reliable Talent", "Lucky"]);

		const extraHigh = applyLucky(original, () => 0.7);
		expect(extraHigh.dice).toEqual([5, 15]);
		expect(extraHigh.natural).toBe(15);
		expect(extraHigh.total).toBe(20);
		expect(extraHigh.flags).toEqual(["Reliable Talent", "Lucky"]);
	});

	it("requires a d20 result with a natural die", () => {
		const damage = rollFeatureDamage(
			makeFeature("Sneak Attack", { damage: { diceCount: 1, diceValue: 6 } }),
			() => 0,
		);
		expect(() => applyLucky(damage)).toThrow();
	});
});
