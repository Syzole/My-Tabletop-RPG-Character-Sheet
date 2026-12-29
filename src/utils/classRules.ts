import type { Class } from "@/types/class";

/**
 * Returns the class hit die for a given class display name.
 * Known values from DEFAULT_HIT_DIE; falls back to 8 for any unknown class.
 */
export function getClassHitDie(className: string): number {
	switch (className) {
		case "Rogue":
			return 8;
		case "Sorcerer":
			return 6;
		case "Warlock":
			return 8;
		case "Fighter":
			return 10;
		default:
			return 8;
	}
}

export type { Class };
