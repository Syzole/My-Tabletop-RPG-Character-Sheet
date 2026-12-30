import type { Class, ClassingStartingInfo } from "@/types/class";
import type { CharacterSpellcasting, CharacterSpellEntry } from "@/types/spellcasting";
import type { SkillName } from "@/types/skills";
import { AttackType, DamageType } from "@/types/damage";
import { itemRarity } from "@/types/item";
import type { Consumable, Container, Weapon, WondrousItem } from "@/types/item";
import { WeaponCategories, WeaponProperties, Weapons } from "@/types/weapon";
import { classes } from "@/constants/character";
import { statName } from "@/types/stats";
import {
	SORCERER_PHB_CANTRIPS,
	SORCERER_PHB_LEVEL_1_SPELLS,
} from "@/constants/spells";
import { sorcererPHBFeatures } from "@/classes/generated/sorcerer.phb.features";
import { sorcererPHBSubclassFeatures } from "@/classes/generated/sorcerer.phb.subclasses";

const dagger: Weapon = {
	name: "Dagger",
	attackType: AttackType.Melee,
	weaponType: Weapons.Dagger,
	category: WeaponCategories.Simple,
	weight: 1,
	value: 2,
	description: ["A small, sharp blade."],
	damage: { diceCount: 1, diceValue: 4, type: DamageType.Piercing },
	range: { normal: 20, long: 60 },
	quantity: 2,
	equipped: false,
	rarity: itemRarity.Common,
	requiresAttunement: false,
	properties: new Set([
		WeaponProperties.Finesse,
		WeaponProperties.Light,
		WeaponProperties.Thrown,
	]),
};

const lightCrossbow: Weapon = {
	name: "Light Crossbow",
	attackType: AttackType.Ranged,
	weaponType: Weapons.CrossbowLight,
	category: WeaponCategories.Simple,
	weight: 5,
	value: 25,
	description: ["A simple ranged weapon."],
	damage: { diceCount: 1, diceValue: 8, type: DamageType.Piercing },
	range: { normal: 80, long: 320 },
	quantity: 1,
	equipped: false,
	rarity: itemRarity.Common,
	requiresAttunement: false,
	properties: new Set([
		WeaponProperties.Ammunition,
		WeaponProperties.Loading,
		WeaponProperties.Range,
		WeaponProperties.TwoHanded,
	]),
};

const crossbowBolts: Consumable = {
	name: "Crossbow Bolts",
	consumableType: "ammunition",
	effect: "Ammunition for the light crossbow",
	uses: 20,
	maxUses: 20,
	quantity: 20,
	weight: 1.5,
	value: 1,
	rarity: itemRarity.Common,
	requiresAttunement: false,
};

const quarterstaff: Weapon = {
	name: "Quarterstaff",
	attackType: AttackType.Melee,
	weaponType: Weapons.Quarterstaff,
	category: WeaponCategories.Simple,
	weight: 4,
	value: 0.2,
	description: ["A simple melee weapon."],
	damage: { diceCount: 1, diceValue: 6, type: DamageType.Bludgeoning },
	versatileDamage: { diceCount: 1, diceValue: 8 },
	quantity: 1,
	equipped: false,
	rarity: itemRarity.Common,
	requiresAttunement: false,
	properties: new Set([WeaponProperties.Versatile]),
};

const componentPouch: WondrousItem = {
	name: "Component Pouch",
	itemType: "miscellaneous",
	weight: 2,
	value: 25,
	quantity: 1,
	rarity: itemRarity.Common,
	description: ["A small belt pouch holding spell components."],
};

const arcaneFocus: WondrousItem = {
	name: "Arcane Focus",
	itemType: "miscellaneous",
	weight: 1,
	value: 10,
	quantity: 1,
	rarity: itemRarity.Common,
	description: ["An item designed to channel the power of arcane spells."],
};

const dungeoneersPack: Container = {
	name: "Dungeoneer's Pack",
	capacity: 0,
	weight: 61.5,
	value: 12,
	quantity: 1,
	equipped: false,
	rarity: itemRarity.Common,
	requiresAttunement: false,
	description: [
		"Contains: a backpack, a crowbar, a hammer, 10 pitons, 10 torches, a tinderbox, 10 days of rations, and a waterskin. The pack also has 50 feet of hempen rope strapped to the side of it.",
	],
};

const explorersPack: Container = {
	name: "Explorer's Pack",
	capacity: 0,
	weight: 59,
	value: 10,
	quantity: 1,
	equipped: false,
	rarity: itemRarity.Common,
	requiresAttunement: false,
	description: [
		"Contains: a backpack, a bedroll, a mess kit, a tinderbox, 10 torches, 10 days of rations, and a waterskin. The pack also has 50 feet of hempen rope strapped to the side of it.",
	],
};

export const sorcererStartingInfo: ClassingStartingInfo = {
	savingThrowProficiencies: new Set([statName.Constitution, statName.Charisma]),
	skillProficiencies: {
		choose: 2,
		from: new Set<SkillName>([
			"arcana",
			"deception",
			"insight",
			"intimidation",
			"persuasion",
			"religion",
		]),
	},
	armorProficiencies: new Set(),
	weaponProficiencies: new Set([
		Weapons.Dagger,
		Weapons.Dart,
		Weapons.Sling,
		Weapons.Quarterstaff,
		Weapons.CrossbowLight,
	]),
	toolProficiencies: new Set(),
	startingEquipment: {
		automatic: {
			Dagger: { items: [dagger] },
		},
		choices: [
			{
				choose: 1,
				from: {
					"Light Crossbow and 20 Bolts": {
						grants: {
							LightCrossbow: { items: [lightCrossbow] },
							CrossbowBolts: { items: [crossbowBolts] },
						},
					},
					Quarterstaff: { items: [quarterstaff] },
				},
			},
			{
				choose: 1,
				from: {
					"Component Pouch": { items: [componentPouch] },
					"Arcane Focus": { items: [arcaneFocus] },
				},
			},
			{
				choose: 1,
				from: {
					"Dungeoneer's Pack": { items: [dungeoneersPack] },
					"Explorer's Pack": { items: [explorersPack] },
				},
			},
		],
	},
	startingGold: "3d4 x 10 gp",
};

export { sorcererPHBFeatures };

/** Sorcerer subclasses (PHB): Draconic Bloodline and Wild Magic. */
export const sorcererPHBSubclasses = sorcererPHBSubclassFeatures;

export const SORCERER_SLOTS_BY_LEVEL: Record<number, number[]> = {
	1: [2],
	2: [3],
	3: [4, 2],
	4: [4, 3],
	5: [4, 3, 2],
	6: [4, 3, 3],
	7: [4, 3, 3, 1],
	8: [4, 3, 3, 2],
	9: [4, 3, 3, 3, 1],
	10: [4, 3, 3, 3, 2],
	11: [4, 3, 3, 3, 2, 1],
	12: [4, 3, 3, 3, 2, 1],
	13: [4, 3, 3, 3, 2, 1, 1],
	14: [4, 3, 3, 3, 2, 1, 1],
	15: [4, 3, 3, 3, 2, 1, 1, 1],
	16: [4, 3, 3, 3, 2, 1, 1, 1],
	17: [4, 3, 3, 3, 2, 1, 1, 1, 1],
	18: [4, 3, 3, 3, 3, 1, 1, 1, 1],
	19: [4, 3, 3, 3, 3, 2, 1, 1, 1],
	20: [4, 3, 3, 3, 3, 2, 2, 1, 1],
};

export const DRACONIC_ANCESTORS: Record<string, DamageType> = {
	Black: DamageType.Acid,
	Blue: DamageType.Lightning,
	Brass: DamageType.Fire,
	Bronze: DamageType.Lightning,
	Copper: DamageType.Acid,
	Gold: DamageType.Fire,
	Green: DamageType.Poison,
	Red: DamageType.Fire,
	Silver: DamageType.Cold,
	White: DamageType.Cold,
};

export type SorcererSpellSelections = {
	cantrips?: readonly string[];
	leveled?: readonly string[];
};

const DEFAULT_CANTRIP = "Fire Bolt";
const DEFAULT_LEVELED_SPELLS = ["Burning Hands", "Magic Missile"];
const ALL_SORCERER_PHB_SPELLS = {
	...SORCERER_PHB_CANTRIPS,
	...SORCERER_PHB_LEVEL_1_SPELLS,
};

/** Builds initial Sorcerer spells/slots from picks, falling back to starter spells. */
export function createSorcererSpellcasting(
	level: number,
	selections?: SorcererSpellSelections,
): CharacterSpellcasting {
	const slots = SORCERER_SLOTS_BY_LEVEL[Math.min(20, Math.max(1, level))] ?? [];
	const cantripNames = selections?.cantrips ?? [DEFAULT_CANTRIP];
	const leveledNames = selections?.leveled ?? DEFAULT_LEVELED_SPELLS;
	const spells: Record<string, CharacterSpellEntry> = {};
	for (const name of [...cantripNames, ...leveledNames]) {
		const spell = ALL_SORCERER_PHB_SPELLS[name];
		if (!spell) continue;
		spells[spell.name] = {
			spell,
			source: classes.sorcerer,
			ability: statName.Charisma,
		};
	}
	return {
		spells,
		leveledSlots: Object.fromEntries(
			slots.map((max, index) => [index + 1, { used: 0, max }]),
		),
	};
}

export const sorcerer: Class = {
	name: "Sorcerer",
	hitDice: 6,
	startingInfo: sorcererStartingInfo,
	features: sorcererPHBFeatures,
	subclassLevel: 1,
	spellCasterLevel: 1,
	spellCastingAbility: statName.Charisma,
};
