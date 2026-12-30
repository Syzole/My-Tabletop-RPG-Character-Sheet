import type { Character } from "@/types/character";
import type { Feature } from "@/types/feature";
import type { Weapon } from "@/types/item";
import type { SkillName } from "@/types/skills";
import type { Stats } from "@/types/stats";
import {
	calculateAttackBonus,
	calculateWeaponDamageBonus,
} from "@/utils/character";
import {
	rollDice,
	rollDie,
	type Rng,
	type RollResult,
} from "@/utils/dice";
import { getAllFeatures } from "@/utils/feature";
import { getUnlockedFeaturesByLevel } from "@/utils/featureUnlocks";
import { calculateSavingThrow } from "@/utils/savingThrows";
import { calculateSkillModifier } from "@/utils/skills";
import { camelCaseToTitleCase } from "@/utils/text";
import { calculateSpellAttackBonus } from "@/utils/spell";

export type { Rng, RollResult } from "@/utils/dice";

function hasUnlockedFeatureNamed(character: Character, name: string): boolean {
	const features = getUnlockedFeaturesByLevel(getAllFeatures(character), character.level);
	return Object.values(features).some((feature) => feature.name === name);
}

function naturalFlags(natural: number): string[] {
	if (natural === 1) return ["Natural 1"];
	if (natural === 20) return ["Natural 20"];
	return [];
}

function sum(dice: number[]): number {
	return dice.reduce((total, die) => total + die, 0);
}

function capitalize(value: string): string {
	return value.charAt(0).toUpperCase() + value.slice(1);
}

export function rollSkillCheck(
	character: Character,
	skill: SkillName,
	rng: Rng = Math.random,
): RollResult {
	const modifier = calculateSkillModifier(character, skill);
	const natural = rollDie(20, rng);
	const proficiency = character.skills[skill].proficient;
	const reliableTalent =
		(proficiency === "proficient" || proficiency === "expertise") &&
		hasUnlockedFeatureNamed(character, "Reliable Talent");
	const effective = reliableTalent && natural < 10 ? 10 : natural;
	const flags = naturalFlags(natural);
	if (reliableTalent) flags.push("Reliable Talent");

	return {
		kind: "d20",
		label: camelCaseToTitleCase(skill),
		dice: [natural],
		modifier,
		total: effective + modifier,
		natural,
		flags,
	};
}

export function rollSavingThrow(
	character: Character,
	stat: keyof Stats,
	rng: Rng = Math.random,
): RollResult {
	const modifier = calculateSavingThrow(character, stat);
	const natural = rollDie(20, rng);
	const flags = naturalFlags(natural);
	if (stat === "wisdom" && hasUnlockedFeatureNamed(character, "Slippery Mind")) {
		flags.push("Slippery Mind");
	}

	return {
		kind: "d20",
		label: `${capitalize(stat)} Saving Throw`,
		dice: [natural],
		modifier,
		total: natural + modifier,
		natural,
		flags,
	};
}

export function rollAttack(
	character: Character,
	weapon: Weapon,
	rng: Rng = Math.random,
): RollResult {
	const modifier = calculateAttackBonus(weapon, character);
	const natural = rollDie(20, rng);

	return {
		kind: "d20",
		label: weapon.name ?? "Attack",
		dice: [natural],
		modifier,
		total: natural + modifier,
		natural,
		flags: naturalFlags(natural),
	};
}

export function rollWeaponDamage(
	character: Character,
	weapon: Weapon,
	rng: Rng = Math.random,
	options: { versatile?: boolean } = {},
): RollResult {
	const damage =
		options.versatile && weapon.versatileDamage
			? weapon.versatileDamage
			: weapon.damage;
	const dice = rollDice(damage.diceCount, damage.diceValue, rng);
	for (const extra of weapon.additionalDamages ?? []) {
		dice.push(...rollDice(extra.diceCount, extra.diceValue, rng));
	}
	const modifier = calculateWeaponDamageBonus(weapon, character);

	return {
		kind: "damage",
		label: `${weapon.name ?? "Weapon"} Damage`,
		dice,
		modifier,
		total: sum(dice) + modifier,
		flags: [],
	};
}

export function rollFeatureDamage(
	feature: Feature,
	rng: Rng = Math.random,
): RollResult {
	if (!feature.damage) {
		throw new Error(`Feature ${feature.name} has no damage`);
	}
	// shortcut: rolls feature.damage as given; callers pass level-resolved features from getAllFeatures
	const dice = rollDice(feature.damage.diceCount, feature.damage.diceValue, rng);

	return {
		kind: "feature",
		label: feature.name,
		dice,
		modifier: 0,
		total: sum(dice),
		flags: [],
	};
}

export function rollSpellAttack(
	character: Character,
	spellName: string,
	rng: Rng = Math.random,
): RollResult {
	const modifier = calculateSpellAttackBonus(character, spellName);
	const natural = rollDie(20, rng);

	return {
		kind: "d20",
		label: spellName,
		dice: [natural],
		modifier,
		total: natural + modifier,
		natural,
		flags: naturalFlags(natural),
	};
}

function resolveSpellDamageDice(
	character: Character,
	spellName: string,
	castLevel: number,
): { count: number; sides: number } {
	const spell = character.spellcasting?.spells[spellName]?.spell;
	if (!spell) throw new Error(`Spell ${spellName} not found`);
	if (!spell.damage) throw new Error(`Spell ${spellName} has no damage`);

	let count = spell.damage.diceCount;
	let sides = spell.damage.diceValue;
	const scaling = spell.scaling;

	if (scaling?.mode === "characterLevel") {
		const effectiveLevel = Math.min(character.level, scaling.maxLevel);
		let bestThreshold: number | undefined;
		for (const threshold of Object.keys(scaling.damageByLevel).map(Number)) {
			if (
				Number.isFinite(threshold) &&
				threshold <= effectiveLevel &&
				(bestThreshold === undefined || threshold > bestThreshold)
			) {
				bestThreshold = threshold;
			}
		}
		if (bestThreshold !== undefined) {
			const tier = scaling.damageByLevel[bestThreshold];
			count = tier.diceCount;
			sides = tier.diceValue;
		}
	} else if (scaling?.mode === "slot") {
		const cappedCastLevel =
			scaling.maxLevel !== undefined
				? Math.min(castLevel, scaling.maxLevel)
				: castLevel;
		const extraLevels = Math.max(0, cappedCastLevel - scaling.baseLevel);
		count += extraLevels * scaling.diceBySlot.diceCount;
	}

	return { count, sides };
}

export function rollSpellDamage(
	character: Character,
	spellName: string,
	castLevel: number,
	rng: Rng = Math.random,
): RollResult {
	const { count, sides } = resolveSpellDamageDice(character, spellName, castLevel);
	const dice = rollDice(count, sides, rng);

	return {
		kind: "damage",
		label: `${spellName} Damage`,
		dice,
		modifier: 0,
		total: sum(dice),
		flags: [],
	};
}

export function applyLucky(
	original: RollResult,
	rng: Rng = Math.random,
): RollResult {
	if (original.natural === undefined) {
		throw new Error("Lucky can only be applied to a d20 roll with a natural die");
	}

	const reliableTalent = original.flags.includes("Reliable Talent");
	const originalEffective = reliableTalent
		? Math.max(original.natural, 10)
		: original.natural;
	const extra = rollDie(20, rng);
	const extraEffective = reliableTalent ? Math.max(extra, 10) : extra;
	const takeExtra = extraEffective > originalEffective;
	const chosenNatural = takeExtra ? extra : original.natural;
	const chosenEffective = takeExtra ? extraEffective : originalEffective;
	const flags = original.flags.filter(
		(flag) => flag !== "Natural 1" && flag !== "Natural 20" && flag !== "Lucky",
	);
	flags.push(...naturalFlags(chosenNatural), "Lucky");

	return {
		...original,
		dice: [...original.dice, extra],
		total: chosenEffective + original.modifier,
		natural: chosenNatural,
		flags,
	};
}
