import { Character } from "@/types/character";
import { SkillName, skillStatMap } from "@/types/skills";
import { calculateProficiencyBonus } from "./proficiency";
import { getModifier } from "./stats";

export function calculateSkillModifier(character: Character, skill: SkillName): number {
	const baseStat = skillStatMap[skill];
	const modifier = getModifier(character.baseStats[baseStat]);
	const proficiency = character.skills[skill].proficient;
	const profBonus = calculateProficiencyBonus(character.level);

	let bonus = 0;
	if (proficiency === "proficient") bonus = profBonus;
	else if (proficiency === "expertise") bonus = profBonus * 2;
	else if (proficiency === "halfProficient") bonus = Math.floor(profBonus / 2);

	return modifier + bonus;
}

