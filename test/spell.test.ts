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
	formatSpellEffect,
	formatSpellHitOrDC,
	formatSpellRange,
	restoreLeveledSpellSlot,
	restorePactSpellSlot,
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

describe("spell display formatting", () => {
	const withRange = (distance: Record<string, unknown>) =>
		({ range: { distance } }) as unknown as Spell;

	it("formats spell ranges", () => {
		expect(formatSpellRange(withRange({ type: "feet", amount: 30 }))).toBe("30 ft");
		expect(formatSpellRange(withRange({ type: "feet" }))).toBe("ft");
		expect(formatSpellRange(withRange({ type: "touch" }))).toBe("Touch");
		expect(formatSpellRange(withRange({ type: "self" }))).toBe("Self");
		expect(formatSpellRange(withRange({ type: "sight" }))).toBe("Sight");
		expect(formatSpellRange(withRange({ type: "unlimited" }))).toBe("Unlimited");
		expect(formatSpellRange(withRange({ type: "miles", amount: 1 }))).toBe("1 mi");
		expect(formatSpellRange(withRange({ type: "miles" }))).toBe("miles");
		expect(formatSpellRange(withRange({ type: "custom" }))).toBe("Special");
		expect(formatSpellRange(withRange({ type: "special" }))).toBe("Special");
	});

	it("formats spell hit bonuses, save DCs, and missing values", () => {
		const attack = { isAttackRoll: "ranged" } as Spell;
		const save = { saveAbility: "wisdom" } as Spell;
		const character = slotsCharacter();
		const zeroBonus = {
			...character,
			baseStats: { ...character.baseStats, charisma: 6 },
		};
		const negativeBonus = {
			...character,
			baseStats: { ...character.baseStats, charisma: 4 },
		};

		expect(formatSpellHitOrDC(character, "Fire Bolt", attack)).toBe("+5");
		expect(formatSpellHitOrDC(zeroBonus, "Fire Bolt", attack)).toBe("0");
		expect(formatSpellHitOrDC(negativeBonus, "Fire Bolt", attack)).toBe("-1");
		expect(formatSpellHitOrDC(character, "Fire Bolt", save)).toBe("WIS 13");
		expect(formatSpellHitOrDC(character, "Fire Bolt", {} as Spell)).toBe("—");
	});

	it("formats spell damage and missing damage", () => {
		expect(
			formatSpellEffect({
				damage: { diceCount: 1, diceValue: 10, type: "fire" },
			} as Spell),
		).toBe("1d10 Fire");
		expect(
			formatSpellEffect({
				damage: { diceCount: 2, diceValue: 6 },
			} as Spell),
		).toBe("2d6");
		expect(
			formatSpellEffect(
				{
					damage: { diceCount: 1, diceValue: 12, type: "lightning" },
				} as Spell,
				{ count: 2, sides: 12 },
			),
		).toBe("2d12 Lightning");
		expect(formatSpellEffect({} as Spell)).toBe("—");
	});
});
