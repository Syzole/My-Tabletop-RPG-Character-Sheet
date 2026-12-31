import { Character } from "@/types/character";
import { Spell, SpellLevel } from "@/types/spell";
import {
	CharacterSpellEntry,
	CharacterSpellcasting,
} from "@/types/spellcasting";
import { statName } from "@/types/stats";
import { calculateProficiencyBonus } from "./proficiency";
import { getModifier } from "./stats";
import { capitalizeFirstLetter } from "./text";

export { takeLongRest, takeShortRest } from "./rest";

export type CastMethod = "slots" | "pact" | "free";

function withSpellcasting(character: Character, spellcasting: CharacterSpellcasting): Character {
	return { ...character, spellcasting };
}

export function allowsSlotCasting(entry: CharacterSpellEntry): boolean {
	return !entry.freeCasts || entry.freeCasts.canUseSlotsAfterFreeCasts === true;
}

export function canConsumeFreeCast(entry: CharacterSpellEntry): boolean {
	const free = entry.freeCasts;
	return !!free && (free.atWill === true || free.used < free.max);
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
		if (freeCasts.atWill) return character;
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

const SAVE_ABILITY_LABELS: Record<statName, string> = {
	[statName.Strength]: "STR",
	[statName.Dexterity]: "DEX",
	[statName.Constitution]: "CON",
	[statName.Intelligence]: "INT",
	[statName.Wisdom]: "WIS",
	[statName.Charisma]: "CHA",
};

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

export function formatSpellHitOrDC(character: Character, spellName: string, spell: Spell): string {
	if (spell.isAttackRoll === "ranged" || spell.isAttackRoll === "melee") {
		const bonus = calculateSpellAttackBonus(character, spellName);
		return bonus > 0 ? `+${bonus}` : bonus.toString();
	}
	if (spell.saveAbility) {
		return `${SAVE_ABILITY_LABELS[spell.saveAbility]} ${calculateSpellSaveDC(character, spellName)}`;
	}
	return "—";
}

export function formatSpellEffect(
	spell: Spell,
	dice?: { count: number; sides: number },
): string {
	if (!spell.damage) return "—";
	const count = dice?.count ?? spell.damage.diceCount;
	const sides = dice?.sides ?? spell.damage.diceValue;
	const typeText = spell.damage.type ? ` ${capitalizeFirstLetter(spell.damage.type)}` : "";
	return `${count}d${sides}${typeText}`;
}
