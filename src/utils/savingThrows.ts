import { Character } from "../types/character";
import { Stats } from "../types/stats";
import { getAllFeatures } from "@/utils/feature";
import { getUnlockedFeaturesByLevel } from "@/utils/featureUnlocks";
import { calculateProficiencyBonus } from "./proficiency";
import { getModifier } from "./stats";

function hasUnlockedFeatureNamed(character: Character, name: string): boolean {
	const features = getUnlockedFeaturesByLevel(getAllFeatures(character), character.level);
	return Object.values(features).some((feature) => feature.name === name);
}

export function isSavingThrowProficient(character: Character, stat: keyof Stats): boolean {
	if (character.savingThrows?.[stat] === "proficient") return true;
	return stat === "wisdom" && hasUnlockedFeatureNamed(character, "Slippery Mind");
}

export function calculateSavingThrow(character: Character, stat: keyof Stats): number {
	const statMod = getModifier(character.baseStats[stat]);
	const profBonus = isSavingThrowProficient(character, stat)
		? calculateProficiencyBonus(character.level)
		: 0;

	return statMod + profBonus;
}
