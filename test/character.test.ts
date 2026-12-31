import { describe, expect, it } from "vitest";
import { makeCharacter, makeFeature } from "./fixtures";
import type { Armor, Weapon } from "@/types/item";
import { WeaponCategories, Weapons, WeaponProperties } from "@/types/weapon";
import { calculateAC, calculateAttackBonus, calculateInitiative } from "@/utils/character";
import { testRogue } from "@/private-assets/mocks/testRogue";

const baseStats = {
	strength: 16,
	dexterity: 14,
	constitution: 12,
	intelligence: 10,
	wisdom: 10,
	charisma: 8,
};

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

describe("calculateAC", () => {
	it("uses 10 + dexterity when unarmored", () => {
		expect(calculateAC(makeCharacter({ baseStats }))).toBe(12);
	});

	it("adds unarmored-only AC modifiers", () => {
		const feats = {
			Unarmored: makeFeature("Unarmored", {
				modifiers: [{ target: "ac", condition: { isWearingArmor: false }, value: 1 }],
			}),
		};
		expect(calculateAC(makeCharacter({ baseStats, feats }))).toBe(13);
	});

	it("uses armor AC + capped dexterity and ignores unarmored-only bonuses", () => {
		const armor = {
			name: "Scale Mail",
			rarity: "None",
			armorClass: 14,
			maxDexBonus: 2,
			type: "medium",
			equipped: true,
		} as Armor;
		const feats = {
			Unarmored: makeFeature("Unarmored", {
				modifiers: [{ target: "ac", condition: { isWearingArmor: false }, value: 1 }],
			}),
		};

		const character = makeCharacter({
			baseStats: { ...baseStats, dexterity: 18 },
			armor,
			feats,
		});
		expect(calculateAC(character)).toBe(16);
	});
});

describe("calculateInitiative", () => {
	it("adds dexterity modifier plus initiative modifiers", () => {
		const feats = {
			Alert: makeFeature("Alert", { modifiers: [{ target: "initiative", value: 5 }] }),
		};

		expect(calculateInitiative(makeCharacter({ baseStats }))).toBe(2);
		expect(calculateInitiative(makeCharacter({ baseStats, feats }))).toBe(7);
	});
});

describe("calculateAttackBonus", () => {
	it("adds proficiency when proficient with the weapon", () => {
		const longsword = makeWeapon();
		const proficient = makeCharacter({
			level: 5,
			baseStats,
			proficiencies: {
				armor: new Set(),
				weapons: new Set([Weapons.Longsword]),
				tools: new Set(),
				languages: new Set(),
			},
		});
		const notProficient = makeCharacter({ level: 5, baseStats });

		expect(calculateAttackBonus(longsword, proficient)).toBe(6);
		expect(calculateAttackBonus(longsword, notProficient)).toBe(3);
	});

	it("expands simple/martial category proficiencies", () => {
		const character = makeCharacter({
			level: 5,
			baseStats,
			proficiencies: {
				armor: new Set(),
				weapons: new Set([WeaponCategories.Simple]),
				tools: new Set(),
				languages: new Set(),
			},
		});
		const shortbow = makeWeapon({
			name: "Shortbow",
			weaponType: Weapons.Shortbow,
			category: WeaponCategories.Simple,
			attackType: "ranged",
			damage: { diceCount: 1, diceValue: 6, type: "piercing" },
		});

		expect(calculateAttackBonus(shortbow, character)).toBe(5);
	});

	it("uses the higher of strength or dexterity for finesse weapons", () => {
		const rapier = makeWeapon({
			weaponType: Weapons.Rapier,
			properties: new Set([WeaponProperties.Finesse]),
		});
		const character = makeCharacter({
			level: 1,
			baseStats: { ...baseStats, strength: 10, dexterity: 16 },
		});

		expect(calculateAttackBonus(rapier, character)).toBe(3);
	});

	it("applies attack roll modifiers only to matching attack types", () => {
		const feats = {
			Archery: makeFeature("Archery", {
				modifiers: [{ target: "attackRoll", condition: { attackType: "ranged" }, value: 2 }],
			}),
		};
		const character = makeCharacter({ level: 5, baseStats, feats });
		const longsword = makeWeapon();
		const shortbow = makeWeapon({
			name: "Shortbow",
			weaponType: Weapons.Shortbow,
			category: WeaponCategories.Simple,
			attackType: "ranged",
			damage: { diceCount: 1, diceValue: 6, type: "piercing" },
		});

		expect(calculateAttackBonus(longsword, character)).toBe(3);
		expect(calculateAttackBonus(shortbow, character)).toBe(4);
	});

	it("mock rogue's Archery adds +2 to ranged rolls only", () => {
		const shortbow = makeWeapon({
			name: "Shortbow",
			weaponType: Weapons.Shortbow,
			category: WeaponCategories.Simple,
			attackType: "ranged",
			damage: { diceCount: 1, diceValue: 6, type: "piercing" },
		});
		const rapier = makeWeapon({
			weaponType: Weapons.Rapier,
			properties: new Set([WeaponProperties.Finesse]),
		});

		// DEX 15 (+2) + proficiency (+2) + Archery (+2); rapier gets no Archery bonus
		expect(calculateAttackBonus(shortbow, testRogue)).toBe(6);
		expect(calculateAttackBonus(rapier, testRogue)).toBe(4);
	});
});
