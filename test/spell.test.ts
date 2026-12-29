import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Character } from "@/types/character";
import type { Spell } from "@/types/spell";
import { SpellLevel } from "@/types/spell";
import type { CharacterSpellcasting } from "@/types/spellcasting";
import { statName } from "@/types/stats";
import {
	calculateSpellAttackBonus,
	calculateSpellSaveDC,
	castSpell,
	restoreLeveledSpellSlot,
	restorePactSpellSlot,
	takeLongRest,
	takeShortRest,
} from "@/utils/spell";

beforeEach(() => {
	vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
	vi.restoreAllMocks();
});

const fireBolt = { name: "Fire Bolt", level: SpellLevel.Cantrip } as Spell;
const scorchingRay = { name: "Scorching Ray", level: SpellLevel.Second } as Spell;
const shield = { name: "Shield", level: SpellLevel.First } as Spell;

function makeCharacter(spellcasting: CharacterSpellcasting): Character {
	return {
		level: 1,
		baseStats: { charisma: 16 },
		spellcasting,
	} as unknown as Character;
}

function slotsCharacter(overrides: Partial<CharacterSpellcasting> = {}): Character {
	return makeCharacter({
		spells: {
			"Fire Bolt": { spell: fireBolt, source: "Feat", ability: statName.Charisma },
			"Scorching Ray": { spell: scorchingRay, source: "Feat", ability: statName.Charisma },
			Shield: { spell: shield, source: "Feat", ability: statName.Charisma },
		},
		leveledSlots: { 1: { used: 0, max: 2 }, 2: { used: 0, max: 1 } },
		...overrides,
	});
}

describe("castSpell", () => {
	it("rejects invalid cast levels, missing pools, and exhausted slots", () => {
		expect(castSpell(slotsCharacter(), "slots", "Scorching Ray", 1)).toBeNull();
		expect(castSpell(slotsCharacter(), "slots", "Shield", 5)).toBeNull();
		expect(castSpell(slotsCharacter(), "pact", "Shield", 1)).toBeNull();
		expect(
			castSpell(
				slotsCharacter({ leveledSlots: { 1: { used: 2, max: 2 } } }),
				"slots",
				"Shield",
				1,
			),
		).toBeNull();
		expect(castSpell(slotsCharacter(), "slots", "Missing", 1)).toBeNull();
		expect(castSpell({} as Character, "slots", "Shield", 1)).toBeNull();
	});

	it("spends leveled slots on a copy and leaves the input untouched", () => {
		const character = slotsCharacter();
		const next = castSpell(character, "slots", "Scorching Ray", 2);

		expect(next).not.toBeNull();
		expect(next?.spellcasting?.leveledSlots?.[2].used).toBe(1);
		expect(character.spellcasting?.leveledSlots?.[2].used).toBe(0);
		expect(next).not.toBe(character);
	});

	it("does not spend resources on cantrips", () => {
		const character = slotsCharacter();
		const next = castSpell(character, "slots", "Fire Bolt", 0);

		expect(next).toBe(character);
		expect(next?.spellcasting?.leveledSlots?.[1].used).toBe(0);
	});

	it("casts pact spells at the pact slot level", () => {
		const character = slotsCharacter({ pactSlots: { slotLevel: 2, max: 1, used: 0 } });

		expect(castSpell(character, "pact", "Shield", 1)).toBeNull();

		const next = castSpell(character, "pact", "Shield", 2);
		expect(next?.spellcasting?.pactSlots?.used).toBe(1);
		expect(character.spellcasting?.pactSlots?.used).toBe(0);
	});

	it("uses free casts before slots and respects slot-casting opt-in", () => {
		const withFree = slotsCharacter({
			spells: {
				Shield: {
					spell: shield,
					source: "Feat",
					ability: statName.Charisma,
					freeCasts: {
						max: 1,
						used: 0,
						reset: "longRest",
						canUseSlotsAfterFreeCasts: true,
					},
				},
			},
		});

		const afterFree = castSpell(withFree, "free", "Shield", 1);
		expect(afterFree?.spellcasting?.spells.Shield.freeCasts?.used).toBe(1);
		expect(afterFree?.spellcasting?.leveledSlots?.[1].used).toBe(0);
		expect(withFree.spellcasting?.spells.Shield.freeCasts?.used).toBe(0);
		expect(castSpell(afterFree!, "free", "Shield", 1)).toBeNull();

		const afterSlot = castSpell(afterFree!, "slots", "Shield", 1);
		expect(afterSlot?.spellcasting?.leveledSlots?.[1].used).toBe(1);

		const noSlots = slotsCharacter({
			spells: {
				Shield: {
					spell: shield,
					source: "Feat",
					ability: statName.Charisma,
					freeCasts: { max: 1, used: 0, reset: "longRest" },
				},
			},
		});
		expect(castSpell(noSlots, "slots", "Shield", 1)).toBeNull();
	});
});

describe("spell attack bonus and save DC", () => {
	it("derives bonus and DC from casting ability and level", () => {
		const character = slotsCharacter();

		expect(calculateSpellAttackBonus(character, "Fire Bolt")).toBe(5);
		expect(calculateSpellSaveDC(character, "Fire Bolt")).toBe(13);
		expect(calculateSpellAttackBonus(character, "Missing")).toBe(0);
		expect(calculateSpellSaveDC(character, "Missing")).toBe(0);
	});
});

describe("slot restoration", () => {
	it("restores one slot at a time on a copy and returns null when nothing is used", () => {
		const character = slotsCharacter({
			leveledSlots: { 1: { used: 2, max: 2 } },
			pactSlots: { slotLevel: 1, max: 1, used: 1 },
		});

		expect(restoreLeveledSpellSlot(character, 2)).toBeNull();

		const restored = restoreLeveledSpellSlot(character, 1);
		expect(restored?.spellcasting?.leveledSlots?.[1].used).toBe(1);
		expect(character.spellcasting?.leveledSlots?.[1].used).toBe(2);

		const restoredPact = restorePactSpellSlot(character);
		expect(restoredPact?.spellcasting?.pactSlots?.used).toBe(0);
		expect(character.spellcasting?.pactSlots?.used).toBe(1);

		expect(restorePactSpellSlot(slotsCharacter())).toBeNull();
	});
});

describe("rests", () => {
	const character = makeCharacter({
		spells: {
			Short: {
				spell: shield,
				source: "Feat",
				ability: statName.Charisma,
				freeCasts: { max: 1, used: 1, reset: "shortRest" },
			},
			Long: {
				spell: shield,
				source: "Feat",
				ability: statName.Charisma,
				freeCasts: { max: 1, used: 1, reset: "longRest" },
			},
			Dawn: {
				spell: shield,
				source: "Feat",
				ability: statName.Charisma,
				freeCasts: { max: 1, used: 1, reset: "dawn" },
			},
			Other: {
				spell: shield,
				source: "Feat",
				ability: statName.Charisma,
				freeCasts: { max: 1, used: 1, reset: "other" },
			},
		},
		leveledSlots: { 1: { used: 1, max: 1 } },
		pactSlots: { slotLevel: 1, max: 1, used: 1 },
	});

	it("short rest refreshes pact slots and short-rest free casts only", () => {
		const shortRest = takeShortRest(character);

		expect(shortRest.spellcasting?.pactSlots?.used).toBe(0);
		expect(shortRest.spellcasting?.leveledSlots?.[1].used).toBe(1);
		expect(shortRest.spellcasting?.spells.Short.freeCasts?.used).toBe(0);
		expect(shortRest.spellcasting?.spells.Long.freeCasts?.used).toBe(1);
		expect(character.spellcasting?.pactSlots?.used).toBe(1);
		expect(character.spellcasting?.spells.Short.freeCasts?.used).toBe(1);
	});

	it("long rest refreshes all slots and free casts except 'other'", () => {
		const longRest = takeLongRest(character);

		expect(longRest.spellcasting?.pactSlots?.used).toBe(0);
		expect(longRest.spellcasting?.leveledSlots?.[1].used).toBe(0);
		expect(longRest.spellcasting?.spells.Short.freeCasts?.used).toBe(0);
		expect(longRest.spellcasting?.spells.Long.freeCasts?.used).toBe(0);
		expect(longRest.spellcasting?.spells.Dawn.freeCasts?.used).toBe(0);
		expect(longRest.spellcasting?.spells.Other.freeCasts?.used).toBe(1);
		expect(character.spellcasting?.leveledSlots?.[1].used).toBe(1);
	});
});
