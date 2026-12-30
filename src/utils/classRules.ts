import { rogue } from "@/classes/rouge";
import { sorcerer } from "@/classes/sorcerer";
import type { Class } from "@/types/class";

const CLASS_HIT_DIE: Partial<Record<string, number>> = {
	[rogue.name]: rogue.hitDice,
	[sorcerer.name]: sorcerer.hitDice,
	// Classes without an app-side definition still use their PHB hit die.
	Warlock: 8,
	Fighter: 10,
};

export function getClassHitDie(className: string): number {
	return CLASS_HIT_DIE[ className ] ?? 8;
}

export type { Class };
