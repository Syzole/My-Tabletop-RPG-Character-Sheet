import type { Character } from "@/types/character";
import type { Spell } from "@/types/spell";
import { statName } from "@/types/stats";
import { capitalizeFirstLetter } from "@/utils/text";
import { calculateSpellAttackBonus, calculateSpellSaveDC } from "@/utils/spell";

export function formatSpellRange(spell: Spell): string {
	const { distance } = spell.range;
	switch (distance.type) {
		case "feet":
			return distance.amount != null ? `${distance.amount} ft` : "ft";
		case "touch":
			return "Touch";
		case "self":
			return "Self";
		case "sight":
			return "Sight";
		case "unlimited":
			return "Unlimited";
		case "miles":
			return distance.amount != null ? `${distance.amount} mi` : "miles";
		case "custom":
			return "Special";
		default:
			return capitalizeFirstLetter(distance.type);
	}
}

export function formatSaveAbility(saveAbility: statName): string {
	const saveAbilities: Record<statName, string> = {
		[statName.Strength]: "STR",
		[statName.Dexterity]: "DEX",
		[statName.Constitution]: "CON",
		[statName.Intelligence]: "INT",
		[statName.Wisdom]: "WIS",
		[statName.Charisma]: "CHA",
	};
	return saveAbilities[saveAbility];
}

export function formatSpellHitOrDC(
	character: Character,
	spellName: string,
	spell: Spell,
): string {
	if (spell.isAttackRoll === "ranged" || spell.isAttackRoll === "melee") {
		const bonus = calculateSpellAttackBonus(character, spellName);
		return bonus > 0 ? `+${bonus}` : bonus.toString();
	}
	if (spell.saveAbility) {
		return `${formatSaveAbility(spell.saveAbility)} ${calculateSpellSaveDC(character, spellName)}`;
	}
	return "—";
}

export function formatSpellEffect(spell: Spell): string {
	if (!spell.damage) return "—";
	const typeText = spell.damage.type ? ` ${capitalizeFirstLetter(spell.damage.type)}` : "";
	return `${spell.damage.diceCount}d${spell.damage.diceValue}${typeText}`;
}
