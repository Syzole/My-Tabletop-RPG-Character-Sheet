import { Character } from "../types/character";
import { Stats } from "../types/stats";
import { calculateProficiencyBonus } from "./proficiency";
import { getModifier } from "./stats";

export function isSavingThrowProficient(character: Character, stat: keyof Stats): boolean {
	return character.savingThrows?.[stat] === "proficient";
}

export function calculateSavingThrow(character: Character, stat: keyof Stats): number {
	const statMod = getModifier(character.baseStats[stat]);
	const profBonus = isSavingThrowProficient(character, stat)
		? calculateProficiencyBonus(character.level)
		: 0;

	return statMod + profBonus;
}
