import { describe, expect, it } from "vitest";
import type { Spell } from "@/types/spell";
import { SpellLevel } from "@/types/spell";
import { statName } from "@/types/stats";
import { isArmor, isConsumable, isShield, isTool, isWeapon, isWondrousItem } from "@/types/item";
import { isFeature } from "@/types/feature";
import { isSpellEntry } from "@/types/spellcasting";
import { formatPropertyKey } from "@/utils/text";
import {
	canConsumeFreeCast,
	canConsumePactSlot,
	canConsumeSlot,
} from "@/utils/spell";
import {
	formatSpellEffect,
	formatSpellHitOrDC,
	formatSpellRange,
} from "@/utils/spellDisplay";
import { makeCharacter } from "./fixtures";

const attackSpell = {
	name: "Fire Bolt",
	level: SpellLevel.Cantrip,
	isAttackRoll: "ranged",
	range: { type: "point", distance: { type: "feet", amount: 120 } },
	damage: { diceCount: 1, diceValue: 10, type: "fire" },
} as Spell;

const saveSpell = {
	name: "Burning Hands",
	level: SpellLevel.First,
	saveAbility: statName.Dexterity,
	range: { type: "cone", distance: { type: "self" } },
	damage: { diceCount: 3, diceValue: 6, type: "fire" },
} as Spell;

const controlSpell = {
	name: "Light",
	level: SpellLevel.Cantrip,
	range: { type: "point", distance: { type: "touch" } },
} as Spell;

const caster = makeCharacter({
	level: 5,
	baseStats: {
		strength: 10,
		dexterity: 10,
		constitution: 10,
		intelligence: 10,
		wisdom: 10,
		charisma: 16,
	},
	spellcasting: {
		spells: {
			"Fire Bolt": { spell: attackSpell, source: "Class", ability: statName.Charisma },
			"Burning Hands": { spell: saveSpell, source: "Class", ability: statName.Charisma },
			Light: { spell: controlSpell, source: "Class", ability: statName.Charisma },
		},
	},
});

describe("spell display helpers", () => {
	it("formats attack bonus, save DC, range, and effect consistently", () => {
		expect(formatSpellHitOrDC(caster, "Fire Bolt", attackSpell)).toBe("+6");
		expect(formatSpellHitOrDC(caster, "Burning Hands", saveSpell)).toBe("DEX 14");
		expect(formatSpellHitOrDC(caster, "Light", controlSpell)).toBe("—");
		expect(formatSpellRange(attackSpell)).toBe("120 ft");
		expect(formatSpellRange(saveSpell)).toBe("Self");
		expect(formatSpellRange(controlSpell)).toBe("Touch");
		expect(formatSpellEffect(attackSpell)).toBe("1d10 Fire");
		expect(formatSpellEffect(controlSpell)).toBe("—");
	});

	it("formats negative attack bonuses without a plus sign", () => {
		const weakCaster = makeCharacter({
			level: 1,
			baseStats: { ...caster.baseStats, charisma: 2 },
			spellcasting: caster.spellcasting,
		});
		expect(formatSpellHitOrDC(weakCaster, "Fire Bolt", attackSpell)).toBe("-2");
	});
});

describe("shared cast eligibility helpers", () => {
	const entry = {
		spell: saveSpell,
		source: "Class",
		ability: statName.Charisma,
	};

	it("checks free casts and slot pools without mutating", () => {
		const freeEntry = { ...entry, freeCasts: { max: 1, used: 0, reset: "longRest" as const } };
		expect(canConsumeFreeCast(freeEntry)).toBe(true);
		expect(canConsumeFreeCast({ ...freeEntry, freeCasts: { ...freeEntry.freeCasts, used: 1 } })).toBe(false);

		const spellcasting = {
			spells: {},
			leveledSlots: { 1: { used: 0, max: 1 } },
			pactSlots: { slotLevel: 2, used: 0, max: 1 },
		};
		expect(canConsumeSlot(spellcasting, 1, entry)).toBe(true);
		expect(canConsumeSlot({ ...spellcasting, leveledSlots: { 1: { used: 1, max: 1 } } }, 1, entry)).toBe(false);
		expect(canConsumeSlot(spellcasting, 1, { ...entry, freeCasts: { max: 1, used: 0, reset: "longRest" } })).toBe(false);
		expect(canConsumePactSlot(spellcasting, entry, 2)).toBe(true);
		expect(canConsumePactSlot(spellcasting, entry, 1)).toBe(false);
		expect(canConsumePactSlot({ ...spellcasting, pactSlots: { slotLevel: 2, used: 1, max: 1 } }, entry, 2)).toBe(false);
	});
});

describe("shared type guards", () => {
	it("narrows items, features, and spell entries", () => {
		const weapon = { name: "Dagger", damage: { diceCount: 1, diceValue: 4, type: "piercing" }, weaponType: "dagger" };
		const armor = { name: "Leather", armorClass: 11, type: "light" };
		const shield = { name: "Shield", acBonus: 2 };
		const potion = { name: "Potion", uses: 1, maxUses: 1, effect: "heal", consumableType: "potion" };
		const tool = { name: "Tools", toolType: "thieves' tools" };
		const wand = { name: "Wand", abilities: [{ name: "Spark", description: "", activationType: "action" }] };

		expect(isWeapon(weapon)).toBe(true);
		expect(isWeapon(armor)).toBe(false);
		expect(isArmor(armor)).toBe(true);
		expect(isShield(shield)).toBe(true);
		expect(isConsumable(potion)).toBe(true);
		expect(isTool(tool)).toBe(true);
		expect(isWondrousItem(wand)).toBe(true);
		expect(isWeapon(null)).toBe(false);

		expect(isFeature({ type: "Bonus Action" })).toBe(true);
		expect(isFeature({ type: "Weapon" })).toBe(false);
		expect(isFeature(weapon)).toBe(false);
		expect(isSpellEntry({ spell: saveSpell, ability: statName.Charisma })).toBe(true);
		expect(isSpellEntry(weapon)).toBe(false);
	});

	it("keeps property label special cases while sharing camel-case formatting", () => {
		expect(formatPropertyKey("ac")).toBe("AC");
		expect(formatPropertyKey("dmg2")).toBe("Damage (2 handed)");
		expect(formatPropertyKey("twoHanded")).toBe("Two Handed");
	});
});
