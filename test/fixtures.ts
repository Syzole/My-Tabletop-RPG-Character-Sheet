import type { Character } from "@/types/character";
import type { Feature } from "@/types/feature";
import { defaultSkills } from "@/types/skills";
import type { Stats } from "@/types/stats";

const baseStats: Stats = {
	strength: 10,
	dexterity: 10,
	constitution: 10,
	intelligence: 10,
	wisdom: 10,
	charisma: 10,
};

export function makeFeature(name: string, overrides: Partial<Feature> = {}): Feature {
	return {
		name,
		type: "Passive",
		description: `${name} description`,
		source: "Feat",
		...overrides,
	};
}

export function makeCharacter(overrides: Partial<Character> = {}): Character {
	return {
		level: 1,
		baseStats,
		race: { features: {} },
		skills: structuredClone(defaultSkills),
		proficiencies: {
			armor: new Set(),
			weapons: new Set(),
			tools: new Set(),
			languages: new Set(),
		},
		...overrides,
	} as unknown as Character;
}
