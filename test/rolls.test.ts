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
	rollAbilityCheck,
	rollAttack,
	rollFeatureDamage,
	rollInitiative,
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

		const normal = rollSkillCheck(character, "stealth", "normal", () => 0.2);
		expect(normal).toEqual({
			kind: "d20",
			label: "Stealth",
			dice: [5],
			modifier: 5,
			total: 10,
			natural: 5,
			flags: [],
		});

		const natOne = rollSkillCheck(character, "stealth", "normal", () => 0);
		expect(natOne.natural).toBe(1);
		expect(natOne.total).toBe(6);
		expect(natOne.flags).toEqual(["Natural 1"]);

		const natTwenty = rollSkillCheck(character, "stealth", "normal", () => 0.999999);
		expect(natTwenty.natural).toBe(20);
		expect(natTwenty.total).toBe(25);
		expect(natTwenty.flags).toEqual(["Natural 20"]);

		expect(character).toEqual(snapshot);
	});

	it("rolls advantage and disadvantage with two d20s keeping the higher or lower die", () => {
		const character = makeRollCharacter();

		const advantage = rollSkillCheck(character, "stealth", "advantage", sequenceRng(0.2, 0.7));
		expect(advantage.dice).toEqual([5, 15]);
		expect(advantage.natural).toBe(15);
		expect(advantage.total).toBe(20);
		expect(advantage.flags).toEqual([]);

		const disadvantage = rollSkillCheck(character, "stealth", "disadvantage", sequenceRng(0.2, 0.7));
		expect(disadvantage.dice).toEqual([5, 15]);
		expect(disadvantage.natural).toBe(5);
		expect(disadvantage.total).toBe(10);

		const advantageNatTwenty = rollSkillCheck(
			character,
			"stealth",
			"advantage",
			sequenceRng(0.999999, 0),
		);
		expect(advantageNatTwenty.dice).toEqual([20, 1]);
		expect(advantageNatTwenty.natural).toBe(20);
		expect(advantageNatTwenty.flags).toEqual(["Natural 20"]);
	});

	it("uses proficiency and expertise but ignores Reliable Talent feature math", () => {
		const character = makeRollCharacter({
			level: 7,
			features: { "Reliable Talent": makeFeature("Reliable Talent") },
		});

		const proficient = rollSkillCheck(character, "stealth", "normal", () => 0.2);
		expect(proficient.modifier).toBe(5);
		expect(proficient.total).toBe(10);
		expect(proficient.flags).toEqual([]);

		const expertise = rollSkillCheck(character, "acrobatics", "normal", () => 0.2);
		expect(expertise.modifier).toBe(8);
		expect(expertise.total).toBe(13);

		const plain = makeRollCharacter({ level: 7 });
		const plainRoll = rollSkillCheck(plain, "stealth", "normal", () => 0.2);
		expect(plainRoll.total).toBe(10);
		expect(plainRoll.flags).toEqual([]);
	});
});

describe("saving throws", () => {
	it("uses only saving throw proficiency, ignoring Slippery Mind feature math", () => {
		const character = makeRollCharacter({
			level: 15,
			features: { "Slippery Mind": makeFeature("Slippery Mind") },
		});
		expect(isSavingThrowProficient(character, "wisdom")).toBe(false);
		expect(calculateSavingThrow(character, "wisdom")).toBe(2);

		const proficient = makeRollCharacter({
			savingThrows: { ...savingThrows, dexterity: "proficient" },
		});
		expect(isSavingThrowProficient(proficient, "dexterity")).toBe(true);
		expect(calculateSavingThrow(proficient, "dexterity")).toBe(5);
	});

	it("rolls saving throws with proficiency modifier and modes", () => {
		const character = makeRollCharacter({
			savingThrows: { ...savingThrows, wisdom: "proficient" },
			features: { "Slippery Mind": makeFeature("Slippery Mind") },
		});
		const roll = rollSavingThrow(character, "wisdom", "normal", () => 0.5);

		expect(roll).toEqual({
			kind: "d20",
			label: "Wisdom Saving Throw",
			dice: [11],
			modifier: 5,
			total: 16,
			natural: 11,
			flags: [],
		});

		const advantage = rollSavingThrow(character, "wisdom", "advantage", sequenceRng(0.2, 0.7));
		expect(advantage.dice).toEqual([5, 15]);
		expect(advantage.natural).toBe(15);
		expect(advantage.total).toBe(20);

		const disadvantage = rollSavingThrow(character, "wisdom", "disadvantage", sequenceRng(0.2, 0.7));
		expect(disadvantage.dice).toEqual([5, 15]);
		expect(disadvantage.natural).toBe(5);
		expect(disadvantage.total).toBe(10);

		const natOne = rollSavingThrow(character, "wisdom", "normal", () => 0);
		expect(natOne.flags).toEqual(["Natural 1"]);
	});
});

describe("ability checks", () => {
	it("rolls ability checks using the base stat modifier only", () => {
		const character = makeRollCharacter({
			savingThrows: { ...savingThrows, strength: "proficient" },
			baseStats: { ...baseStats, strength: 16 },
		});

		expect(rollAbilityCheck(character, "strength", "normal", () => 0.5)).toEqual({
			kind: "d20",
			label: "Strength Check",
			dice: [11],
			modifier: 3,
			total: 14,
			natural: 11,
			flags: [],
		});

		const advantage = rollAbilityCheck(character, "strength", "advantage", sequenceRng(0.2, 0.7));
		expect(advantage.natural).toBe(15);
		expect(advantage.total).toBe(18);

		expect(rollAbilityCheck(character, "strength", "normal", () => 0).flags).toEqual(["Natural 1"]);
	});
});

describe("initiative", () => {
	it("rolls initiative using the character's initiative modifier", () => {
		const character = makeRollCharacter();

		expect(rollInitiative(character, "normal", () => 0.5)).toEqual({
			kind: "d20",
			label: "Initiative",
			dice: [11],
			modifier: 2,
			total: 13,
			natural: 11,
			flags: [],
		});

		const advantage = rollInitiative(character, "advantage", sequenceRng(0.2, 0.7));
		expect(advantage.natural).toBe(15);
		expect(advantage.total).toBe(17);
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
