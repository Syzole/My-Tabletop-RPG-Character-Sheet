import { Character } from "@/types/character";
import { SpellLevel } from "@/types/spell";
import {
	CharacterSpellEntry,
	CharacterSpellcasting,
} from "@/types/spellcasting";
import { calculateProficiencyBonus } from "./proficiency";
import { getModifier } from "./stats";

export { takeLongRest, takeShortRest } from "./rest";

export type CastMethod = "slots" | "pact" | "free";

function withSpellcasting(character: Character, spellcasting: CharacterSpellcasting): Character {
	return { ...character, spellcasting };
}

function allowsSlotCasting(entry: CharacterSpellEntry): boolean {
	return !entry.freeCasts || entry.freeCasts.canUseSlotsAfterFreeCasts === true;
}

/**
 * Cast a spell without mutating the character.
 * Returns the updated character, or null when the cast is not valid.
 */
export function castSpell(
	character: Character,
	method: CastMethod,
	spellName: string,
	castLevel: number,
): Character | null {
	const spellcasting = character.spellcasting;
	if (!spellcasting) {
		console.error("Character has no spellcasting");
		return null;
	}

	const spellEntry = spellcasting.spells[spellName];
	if (!spellEntry) {
		console.error(`Spell ${spellName} not found`);
		return null;
	}

	// Cantrips do not consume resources.
	if (spellEntry.spell.level === SpellLevel.Cantrip) {
		return character;
	}

	if (!Number.isInteger(castLevel) || castLevel < spellEntry.spell.level) {
		console.error(`Spell ${spellName} cannot be cast at level ${castLevel}`);
		return null;
	}

	if (method === "free") {
		const freeCasts = spellEntry.freeCasts;
		if (!freeCasts || freeCasts.used >= freeCasts.max) {
			console.error(`Spell ${spellName} has no free casts left`);
			return null;
		}
		return withSpellcasting(character, {
			...spellcasting,
			spells: {
				...spellcasting.spells,
				[spellName]: {
					...spellEntry,
					freeCasts: { ...freeCasts, used: freeCasts.used + 1 },
				},
			},
		});
	}

	if (!allowsSlotCasting(spellEntry)) {
		console.error(`Spell ${spellName} cannot be cast with spell slots`);
		return null;
	}

	if (method === "pact") {
		const pactSlots = spellcasting.pactSlots;
		if (!pactSlots) {
			console.error(`Spell ${spellName} has no pact slots`);
			return null;
		}
		if (castLevel !== pactSlots.slotLevel) {
			console.error(`Spell ${spellName} must use pact slot level ${pactSlots.slotLevel}`);
			return null;
		}
		if (pactSlots.used >= pactSlots.max) {
			console.error(`Spell ${spellName} has no pact slots left`);
			return null;
		}
		return withSpellcasting(character, {
			...spellcasting,
			pactSlots: { ...pactSlots, used: pactSlots.used + 1 },
		});
	}

	const spellSlot = spellcasting.leveledSlots?.[castLevel];
	if (!spellSlot || spellSlot.used >= spellSlot.max) {
		console.error(`Spell ${spellName} has no spell slots left at level ${castLevel}`);
		return null;
	}
	return withSpellcasting(character, {
		...spellcasting,
		leveledSlots: {
			...spellcasting.leveledSlots,
			[castLevel]: { ...spellSlot, used: spellSlot.used + 1 },
		},
	});
}

/** Restore one leveled spell slot at the given slot level without mutating the character. */
export function restoreLeveledSpellSlot(character: Character, slotLevel: number): Character | null {
	const spellcasting = character.spellcasting;
	const spellSlot = spellcasting?.leveledSlots?.[slotLevel];
	if (!spellcasting || !spellSlot || spellSlot.used <= 0) {
		return null;
	}
	return withSpellcasting(character, {
		...spellcasting,
		leveledSlots: {
			...spellcasting.leveledSlots,
			[slotLevel]: { ...spellSlot, used: spellSlot.used - 1 },
		},
	});
}

export function restorePactSpellSlot(character: Character): Character | null {
	const spellcasting = character.spellcasting;
	const pactSlots = spellcasting?.pactSlots;
	if (!spellcasting || !pactSlots || pactSlots.used <= 0) {
		return null;
	}
	return withSpellcasting(character, {
		...spellcasting,
		pactSlots: { ...pactSlots, used: pactSlots.used - 1 },
	});
}

export function calculateSpellAttackBonus(character: Character, spellName: string): number {
	const spellEntry = character.spellcasting?.spells[spellName];
	if (!spellEntry) {
		console.error(`Spell ${spellName} not found`);
		return 0;
	}

	return getModifier(character.baseStats[spellEntry.ability]) + calculateProficiencyBonus(character.level);
}

export function calculateSpellSaveDC(character: Character, spellName: string): number {
	const spellEntry = character.spellcasting?.spells[spellName];
	if (!spellEntry) {
		console.error(`Spell ${spellName} not found`);
		return 0;
	}

	return 8 + calculateProficiencyBonus(character.level) + getModifier(character.baseStats[spellEntry.ability]);
}
