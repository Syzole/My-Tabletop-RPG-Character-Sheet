import { Character } from "@/types/character";
import { SpellLevel } from "@/types/spell";
import {
	CharacterSpellEntry,
	CharacterSpellcasting,
	LeveledSpellSlotPool,
} from "@/types/spellcasting";
import { calculateProficiencyBonus } from "./proficiency";
import { getModifier } from "./stats";

export type CastMethod = "slots" | "pact" | "free";

function withSpellcasting(character: Character, spellcasting: CharacterSpellcasting): Character {
	return { ...character, spellcasting };
}

export function allowsSlotCasting(entry: CharacterSpellEntry): boolean {
	return !entry.freeCasts || entry.freeCasts.canUseSlotsAfterFreeCasts === true;
}

export function canConsumeFreeCast(entry: CharacterSpellEntry): boolean {
	const free = entry.freeCasts;
	return !!free && free.used < free.max;
}

export function canConsumeSlot(
	spellcasting: CharacterSpellcasting,
	castSlotLevel: number,
	entry: CharacterSpellEntry,
): boolean {
	if (entry.spell.level === SpellLevel.Cantrip) return true;
	if (!allowsSlotCasting(entry)) return false;
	const pool = spellcasting.leveledSlots?.[castSlotLevel];
	return !!(pool && pool.used < pool.max);
}

// Pact slots are only valid in the tier that matches pact.slotLevel.
export function canConsumePactSlot(
	spellcasting: CharacterSpellcasting,
	entry: CharacterSpellEntry,
	castSlotLevel: number,
): boolean {
	if (entry.spell.level === SpellLevel.Cantrip) return true;
	if (!allowsSlotCasting(entry)) return false;
	const pact = spellcasting.pactSlots;
	return !!(
		pact &&
		pact.used < pact.max &&
		pact.slotLevel === castSlotLevel &&
		entry.spell.level <= pact.slotLevel
	);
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
		if (!freeCasts || !canConsumeFreeCast(spellEntry)) {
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
		if (!pactSlots || !canConsumePactSlot(spellcasting, spellEntry, castLevel)) {
			console.error(`Spell ${spellName} has no usable pact slots`);
			return null;
		}
		return withSpellcasting(character, {
			...spellcasting,
			pactSlots: { ...pactSlots, used: pactSlots.used + 1 },
		});
	}

	const leveledSlots = spellcasting.leveledSlots;
	const spellSlot = leveledSlots?.[castLevel];
	if (!spellSlot || !canConsumeSlot(spellcasting, castLevel, spellEntry)) {
		console.error(`Spell ${spellName} has no spell slots left at level ${castLevel}`);
		return null;
	}
	return withSpellcasting(character, {
		...spellcasting,
		leveledSlots: {
			...leveledSlots,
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

type FreeCastReset = NonNullable<CharacterSpellEntry["freeCasts"]>["reset"];

function resetSpellcasting(
	character: Character,
	shouldResetFreeCasts: (reset: FreeCastReset) => boolean,
	resetLeveledSlots: boolean,
): Character {
	const spellcasting = character.spellcasting;
	if (!spellcasting) return character;

	const spells: Record<string, CharacterSpellEntry> = {};
	for (const [ key, entry ] of Object.entries(spellcasting.spells)) {
		spells[ key ] =
			entry.freeCasts && shouldResetFreeCasts(entry.freeCasts.reset)
				? { ...entry, freeCasts: { ...entry.freeCasts, used: 0 } }
				: entry;
	}

	const leveledSlots: LeveledSpellSlotPool | undefined =
		resetLeveledSlots && spellcasting.leveledSlots
			? Object.fromEntries(
				Object.entries(spellcasting.leveledSlots).map(([ level, pool ]) => [
					Number(level),
					{ ...pool, used: 0 },
				]),
			)
			: spellcasting.leveledSlots;

	const pactSlots = spellcasting.pactSlots
		? { ...spellcasting.pactSlots, used: 0 }
		: undefined;

	return withSpellcasting(character, {
		...spellcasting,
		spells,
		leveledSlots,
		pactSlots,
	});
}

/** Short rest: refresh pact slots and short-rest free casts. */
export function takeShortRest(character: Character): Character {
	return resetSpellcasting(character, (reset) => reset === "shortRest", false);
}

/** Long rest: refresh all slots and free casts except "other" resets. */
export function takeLongRest(character: Character): Character {
	return resetSpellcasting(character, (reset) => reset !== "other", true);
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
