import { describe, expect, it } from "vitest";
import type { Character } from "@/types/character";
import type { CharacterCommand } from "@/types/commands";
import type { Armor, Item } from "@/types/item";
import type { Spell } from "@/types/spell";
import { SpellLevel } from "@/types/spell";
import type { CharacterSpellcasting } from "@/types/spellcasting";
import { statName } from "@/types/stats";
import { makeCharacter, makeFeature } from "./fixtures";
import {
	applyCharacterCommand,
	CharacterCommandError,
} from "@/utils/characterCommands";

function makeSheetCharacter(overrides: Partial<Character> = {}): Character {
	return makeCharacter({
		name: "Rogue",
		playerName: "Player",
		alignment: "Chaotic Neutral",
		experiencePoints: 100,
		hitPoints: { current: 20, max: 24, temporary: 0 },
		deathSaves: { successes: 0, failures: 0, isStabilized: false },
		hitDice: { d8: { total: 3, used: 0 } },
		equipment: {},
		currency: {
			copper: 0,
			silver: 0,
			gold: 10,
			platinum: 0,
			electrum: 0,
		},
		personalityTraits: ["trait"],
		ideals: [],
		bonds: [],
		flaws: [],
		notes: "old notes",
		...overrides,
	} as Partial<Character>);
}

function expectCommandError(
	character: Character,
	command: unknown,
	code?: string,
): void {
	let thrown: unknown;
	try {
		applyCharacterCommand(character, command as CharacterCommand);
	} catch (error) {
		thrown = error;
	}
	expect(thrown).toBeInstanceOf(CharacterCommandError);
	if (code) expect((thrown as CharacterCommandError).code).toBe(code);
}

describe("applyCharacterCommand", () => {
	describe("setNotes", () => {
		it("sets notes without mutating the original", () => {
			const original = makeSheetCharacter();
			const snapshot = structuredClone(original);
			const next = applyCharacterCommand(original, {
				type: "setNotes",
				notes: "new notes",
			});

			expect(next.notes).toBe("new notes");
			expect(original).toEqual(snapshot);
			expect(next).not.toBe(original);
		});

		it("rejects non-string notes", () => {
			const original = makeSheetCharacter();
			expectCommandError(original, { type: "setNotes", notes: 42 });
		});
	});

	describe("setProfile", () => {
		it("updates profile fields", () => {
			const original = makeSheetCharacter();
			const next = applyCharacterCommand(original, {
				type: "setProfile",
				name: "Rook",
				playerName: "Alex",
				alignment: "Lawful Good",
				experiencePoints: 900,
			});

			expect(next.name).toBe("Rook");
			expect(next.playerName).toBe("Alex");
			expect(next.alignment).toBe("Lawful Good");
			expect(next.experiencePoints).toBe(900);
		});

		it("supports partial updates", () => {
			const original = makeSheetCharacter();
			const next = applyCharacterCommand(original, {
				type: "setProfile",
				name: "Rook",
			});

			expect(next.name).toBe("Rook");
			expect(next.playerName).toBe("Player");
			expect(next.alignment).toBe("Chaotic Neutral");
			expect(next.experiencePoints).toBe(100);
		});

		it("rejects invalid alignment", () => {
			const original = makeSheetCharacter();
			expectCommandError(
				original,
				{ type: "setProfile", alignment: "Chaotic Silly" },
				"INVALID_ALIGNMENT",
			);
			expect(original.alignment).toBe("Chaotic Neutral");
		});

		it.each([-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
			"rejects invalid experience points: %s",
			(experiencePoints) => {
				expectCommandError(
					makeSheetCharacter(),
					{ type: "setProfile", experiencePoints },
					"INVALID_EXPERIENCE_POINTS",
				);
			},
		);
	});

	describe("setHitPoints", () => {
		it("updates current, max, and temporary", () => {
			const original = makeSheetCharacter();
			const next = applyCharacterCommand(original, {
				type: "setHitPoints",
				current: 18,
				max: 30,
				temporary: 5,
			});

			expect(next.hitPoints).toEqual({ current: 18, max: 30, temporary: 5 });
			expect(original.hitPoints).toEqual({
				current: 20,
				max: 24,
				temporary: 0,
			});
		});

		it("clamps current when max is lowered", () => {
			const original = makeSheetCharacter();
			const next = applyCharacterCommand(original, {
				type: "setHitPoints",
				max: 12,
			});

			expect(next.hitPoints).toEqual({
				current: 12,
				max: 12,
				temporary: 0,
			});
		});

		it.each([
			{ current: -1 },
			{ current: 1.5 },
			{ max: 0 },
			{ max: -3 },
			{ max: 2.5 },
			{ temporary: -1 },
			{ temporary: 0.5 },
		])("rejects invalid values %o", (values) => {
			expectCommandError(
				makeSheetCharacter(),
				{ type: "setHitPoints", ...values },
				"INVALID_HIT_POINTS",
			);
		});
	});

	describe("damage", () => {
		it("reduces temporary HP first", () => {
			const original = makeSheetCharacter({
				hitPoints: { current: 20, max: 24, temporary: 5 },
			});
			const next = applyCharacterCommand(original, {
				type: "damage",
				amount: 3,
			});

			expect(next.hitPoints).toEqual({
				current: 20,
				max: 24,
				temporary: 2,
			});
			expect(original.hitPoints.temporary).toBe(5);
		});

		it("spills leftover damage into current HP", () => {
			const original = makeSheetCharacter({
				hitPoints: { current: 20, max: 24, temporary: 5 },
			});
			const next = applyCharacterCommand(original, {
				type: "damage",
				amount: 8,
			});

			expect(next.hitPoints).toEqual({
				current: 17,
				max: 24,
				temporary: 0,
			});
		});

		it("floors current HP at 0", () => {
			const original = makeSheetCharacter({
				hitPoints: { current: 3, max: 24, temporary: 2 },
			});
			const next = applyCharacterCommand(original, {
				type: "damage",
				amount: 100,
			});

			expect(next.hitPoints).toEqual({
				current: 0,
				max: 24,
				temporary: 0,
			});
		});

		it("rejects negative or non-integer amounts", () => {
			expectCommandError(
				makeSheetCharacter(),
				{ type: "damage", amount: -1 },
				"INVALID_AMOUNT",
			);
			expectCommandError(
				makeSheetCharacter(),
				{ type: "damage", amount: 1.5 },
				"INVALID_AMOUNT",
			);
		});
	});

	describe("heal", () => {
		it("caps current at max and leaves temporary untouched", () => {
			const original = makeSheetCharacter({
				hitPoints: { current: 20, max: 24, temporary: 4 },
			});
			const next = applyCharacterCommand(original, {
				type: "heal",
				amount: 10,
			});

			expect(next.hitPoints).toEqual({
				current: 24,
				max: 24,
				temporary: 4,
			});
			expect(original.hitPoints.current).toBe(20);
		});

		it("rejects negative or non-integer amounts", () => {
			expectCommandError(
				makeSheetCharacter(),
				{ type: "heal", amount: -1 },
				"INVALID_AMOUNT",
			);
			expectCommandError(
				makeSheetCharacter(),
				{ type: "heal", amount: 2.5 },
				"INVALID_AMOUNT",
			);
		});
	});

	describe("setHitDice", () => {
		it("updates total and used", () => {
			const original = makeSheetCharacter();
			const next = applyCharacterCommand(original, {
				type: "setHitDice",
				diceType: "d8",
				total: 5,
				used: 2,
			});

			expect(next.hitDice.d8).toEqual({ total: 5, used: 2 });
			expect(original.hitDice.d8).toEqual({ total: 3, used: 0 });
		});

		it("creates a new dice entry defaulting used to 0", () => {
			const original = makeSheetCharacter();
			const next = applyCharacterCommand(original, {
				type: "setHitDice",
				diceType: "d6",
				total: 2,
			});

			expect(next.hitDice.d6).toEqual({ total: 2, used: 0 });
			expect(next.hitDice.d8).toEqual({ total: 3, used: 0 });
			expect(original.hitDice).not.toHaveProperty("d6");
		});

		it("clamps used when used exceeds total", () => {
			const next = applyCharacterCommand(makeSheetCharacter(), {
				type: "setHitDice",
				diceType: "d8",
				total: 3,
				used: 7,
			});

			expect(next.hitDice.d8).toEqual({ total: 3, used: 3 });
		});

		it("clamps used when lowering total below used", () => {
			const original = makeSheetCharacter({
				hitDice: { d8: { total: 5, used: 4 } },
			});
			const next = applyCharacterCommand(original, {
				type: "setHitDice",
				diceType: "d8",
				total: 2,
			});

			expect(next.hitDice.d8).toEqual({ total: 2, used: 2 });
			expect(original.hitDice.d8).toEqual({ total: 5, used: 4 });
		});

		it.each([
			{ total: -1 },
			{ total: 1.5 },
			{ used: -1 },
			{ used: 0.5 },
		])("rejects invalid values %o", (values) => {
			expectCommandError(
				makeSheetCharacter(),
				{ type: "setHitDice", diceType: "d8", ...values },
				"INVALID_HIT_DICE",
			);
		});
	});

	describe("setDeathSaves", () => {
		it("updates successes, failures, and stabilized", () => {
			const original = makeSheetCharacter();
			const next = applyCharacterCommand(original, {
				type: "setDeathSaves",
				successes: 2,
				failures: 1,
				isStabilized: true,
			});

			expect(next.deathSaves).toEqual({
				successes: 2,
				failures: 1,
				isStabilized: true,
			});
			expect(original.deathSaves).toEqual({
				successes: 0,
				failures: 0,
				isStabilized: false,
			});
		});

		it("supports partial updates", () => {
			const next = applyCharacterCommand(
				makeSheetCharacter({
					deathSaves: { successes: 1, failures: 2, isStabilized: false },
				}),
				{ type: "setDeathSaves", failures: 3 },
			);

			expect(next.deathSaves).toEqual({
				successes: 1,
				failures: 3,
				isStabilized: false,
			});
		});

		it.each([
			{ successes: -1 },
			{ successes: 4 },
			{ successes: 1.5 },
			{ failures: -1 },
			{ failures: 4 },
			{ failures: 0.5 },
		])("rejects out-of-range values %o", (values) => {
			expectCommandError(
				makeSheetCharacter(),
				{ type: "setDeathSaves", ...values },
				"INVALID_DEATH_SAVES",
			);
		});
	});

	describe("setCurrency", () => {
		it("merges partial currency updates", () => {
			const original = makeSheetCharacter();
			const next = applyCharacterCommand(original, {
				type: "setCurrency",
				currency: { gold: 99, silver: 4 },
			});

			expect(next.currency).toEqual({
				copper: 0,
				silver: 4,
				gold: 99,
				platinum: 0,
				electrum: 0,
			});
			expect(original.currency.gold).toBe(10);
		});

		it("rejects negative or non-integer currency", () => {
			expectCommandError(
				makeSheetCharacter(),
				{ type: "setCurrency", currency: { gold: -1 } },
				"INVALID_CURRENCY",
			);
			expectCommandError(
				makeSheetCharacter(),
				{ type: "setCurrency", currency: { copper: 1.5 } },
				"INVALID_CURRENCY",
			);
		});
	});

	describe("setTextField", () => {
		it("stores a cloned array in the selected field", () => {
			const original = makeSheetCharacter();
			const value = ["brave", "curious"];
			const next = applyCharacterCommand(original, {
				type: "setTextField",
				field: "personalityTraits",
				value,
			});

			expect(next.personalityTraits).toEqual(["brave", "curious"]);
			expect(next.personalityTraits).not.toBe(value);
			expect(original.personalityTraits).toEqual(["trait"]);

			value.push("mutated");
			expect(next.personalityTraits).toEqual(["brave", "curious"]);
		});

		it("rejects non-array values or non-string entries", () => {
			expectCommandError(makeSheetCharacter(), {
				type: "setTextField",
				field: "ideals",
				value: "not an array",
			});
			expectCommandError(makeSheetCharacter(), {
				type: "setTextField",
				field: "bonds",
				value: ["ok", 3],
			});
		});
	});

	describe("addItem", () => {
		const rope: Item = {
			name: "Rope",
			rarity: "Common",
			quantity: 1,
			notes: "50 feet",
		};

		it("clones the item and stores it under the provided name", () => {
			const original = makeSheetCharacter();
			const next = applyCharacterCommand(original, {
				type: "addItem",
				name: "Rope",
				item: rope,
			});

			expect(next.equipment.Rope).toEqual(rope);
			expect(next.equipment.Rope).not.toBe(rope);
			expect(original.equipment).toEqual({});

			rope.notes = "mutated";
			expect(next.equipment.Rope.notes).toBe("50 feet");
		});

		it("merges quantity when the same key is stackable", () => {
			const original = makeSheetCharacter();
			const first = applyCharacterCommand(original, {
				type: "addItem",
				name: "Arrow",
				item: { name: "Arrow", rarity: "Common", quantity: 10 },
			});
			const next = applyCharacterCommand(first, {
				type: "addItem",
				name: "Arrow",
				item: { name: "Arrow", rarity: "Common", quantity: 5 },
			});

			expect(next.equipment.Arrow.quantity).toBe(15);
			expect(first.equipment.Arrow.quantity).toBe(10);
			expect(original.equipment).toEqual({});
		});

		it("uses deterministic suffixed keys for non-stackable collisions", () => {
			const original = makeSheetCharacter();
			const addSword = (name: string): Character =>
				applyCharacterCommand(original, {
					type: "addItem",
					name: "Sword",
					item: { name, rarity: "Common" },
				});

			const first = addSword("Shortsword");
			expect(first.equipment.Sword).toEqual({
				name: "Shortsword",
				rarity: "Common",
			});

			const second = applyCharacterCommand(first, {
				type: "addItem",
				name: "Sword",
				item: { name: "Longsword", rarity: "Common" },
			});
			expect(second.equipment.Sword2).toEqual({
				name: "Longsword",
				rarity: "Common",
			});
			expect(second.equipment.Sword.name).toBe("Shortsword");

			const third = applyCharacterCommand(second, {
				type: "addItem",
				name: "Sword",
				item: { name: "Greatsword", rarity: "Common" },
			});
			expect(third.equipment.Sword3.name).toBe("Greatsword");
			expect(Object.keys(third.equipment).sort()).toEqual([
				"Sword",
				"Sword2",
				"Sword3",
			]);
		});

		it("suffixes when either existing or added quantity is non-numeric", () => {
			const original = makeSheetCharacter({
				equipment: {
					Torch: { name: "Torch", rarity: "Common" },
				},
			});
			const next = applyCharacterCommand(original, {
				type: "addItem",
				name: "Torch",
				item: { name: "Torch", rarity: "Common", quantity: 3 },
			});

			expect(next.equipment.Torch2.quantity).toBe(3);
			expect(next.equipment.Torch.quantity).toBeUndefined();
		});

		it("rejects an empty item name or non-object item", () => {
			expectCommandError(
				makeSheetCharacter(),
				{ type: "addItem", name: "  ", item: rope },
				"INVALID_ITEM_NAME",
			);
			expectCommandError(
				makeSheetCharacter(),
				{ type: "addItem", name: "Rope", item: null },
				"INVALID_ITEM",
			);
		});
	});

	describe("updateItemQuantity", () => {
		it("updates quantity without mutating the original", () => {
			const arrow: Item = { name: "Arrow", rarity: "Common", quantity: 10 };
			const original = makeSheetCharacter({
				equipment: { Arrow: arrow },
			});
			const snapshot = structuredClone(original);
			const next = applyCharacterCommand(original, {
				type: "updateItemQuantity",
				key: "Arrow",
				quantity: 4,
			});

			expect(next.equipment.Arrow.quantity).toBe(4);
			expect(original).toEqual(snapshot);
			expect(next.equipment.Arrow).not.toBe(arrow);
		});

		it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
			"rejects invalid quantity: %s",
			(quantity) => {
				expectCommandError(
					makeSheetCharacter({
						equipment: { Arrow: { name: "Arrow", rarity: "Common", quantity: 1 } },
					}),
					{ type: "updateItemQuantity", key: "Arrow", quantity },
					"INVALID_QUANTITY",
				);
			},
		);

		it("throws ITEM_NOT_FOUND for an unknown key", () => {
			expectCommandError(
				makeSheetCharacter(),
				{ type: "updateItemQuantity", key: "Missing", quantity: 2 },
				"ITEM_NOT_FOUND",
			);
		});
	});

	describe("removeItem", () => {
		it("deletes the item key without mutating the original", () => {
			const original = makeSheetCharacter({
				equipment: {
					Rope: { name: "Rope", rarity: "Common" },
					Torch: { name: "Torch", rarity: "Common" },
				},
			});
			const snapshot = structuredClone(original);
			const next = applyCharacterCommand(original, {
				type: "removeItem",
				key: "Rope",
			});

			expect(next.equipment).toEqual({
				Torch: { name: "Torch", rarity: "Common" },
			});
			expect(original).toEqual(snapshot);
		});

		it("throws ITEM_NOT_FOUND for an unknown key", () => {
			expectCommandError(
				makeSheetCharacter(),
				{ type: "removeItem", key: "Missing" },
				"ITEM_NOT_FOUND",
			);
		});

		it("clears armor when the removed item matches the equipped armor", () => {
			const chainMail: Armor = {
				name: "Chain Mail",
				rarity: "Common",
				armorClass: 16,
				type: "heavy",
			};
			const original = makeSheetCharacter({
				equipment: { "Chain Mail": { ...chainMail, equipped: true } },
				armor: { ...chainMail, equipped: true },
			});
			const next = applyCharacterCommand(original, {
				type: "removeItem",
				key: "Chain Mail",
			});

			expect(next.equipment).toEqual({});
			expect(next.armor).toBeUndefined();
		});

		it("keeps armor when removing a different item", () => {
			const chainMail: Armor = {
				name: "Chain Mail",
				rarity: "Common",
				armorClass: 16,
				type: "heavy",
			};
			const armor = { ...chainMail, equipped: true };
			const original = makeSheetCharacter({
				equipment: {
					"Chain Mail": armor,
					Rope: { name: "Rope", rarity: "Common" },
				},
				armor,
			});
			const next = applyCharacterCommand(original, {
				type: "removeItem",
				key: "Rope",
			});

			expect(next.armor).toEqual(armor);
		});
	});

	describe("setItemEquipped", () => {
		const chainMail: Armor = {
			name: "Chain Mail",
			rarity: "Common",
			armorClass: 16,
			type: "heavy",
		};
		const leather: Armor = {
			name: "Leather",
			rarity: "Common",
			armorClass: 11,
			type: "light",
		};
		const shield: Item = {
			name: "Shield",
			rarity: "Common",
			equipped: true,
			acBonus: 2,
		} as Item;

		it("equips armor, copies it to armor, and unequips other armor but not shields", () => {
			const original = makeSheetCharacter({
				equipment: {
					Leather: { ...leather, equipped: true },
					"Chain Mail": { ...chainMail, equipped: false },
					Shield: shield,
				},
				armor: { ...leather, equipped: true },
			});
			const snapshot = structuredClone(original);
			const next = applyCharacterCommand(original, {
				type: "setItemEquipped",
				key: "Chain Mail",
				equipped: true,
			});

			expect(next.equipment["Chain Mail"].equipped).toBe(true);
			expect(next.equipment.Leather.equipped).toBe(false);
			expect(next.equipment.Shield.equipped).toBe(true);
			expect(next.armor).toEqual({ ...chainMail, equipped: true });
			expect(next.armor).not.toBe(original.equipment["Chain Mail"]);
			expect(original).toEqual(snapshot);
		});

		it("unequipping matching armor clears armor", () => {
			const original = makeSheetCharacter({
				equipment: { "Chain Mail": { ...chainMail, equipped: true } },
				armor: { ...chainMail, equipped: true },
			});
			const next = applyCharacterCommand(original, {
				type: "setItemEquipped",
				key: "Chain Mail",
				equipped: false,
			});

			expect(next.equipment["Chain Mail"].equipped).toBe(false);
			expect(next.armor).toBeUndefined();
		});

		it("unequipping a different armor keeps worn armor", () => {
			const armor = { ...chainMail, equipped: true };
			const original = makeSheetCharacter({
				equipment: {
					"Chain Mail": armor,
					Leather: { ...leather, equipped: false },
				},
				armor,
			});
			const next = applyCharacterCommand(original, {
				type: "setItemEquipped",
				key: "Leather",
				equipped: false,
			});

			expect(next.equipment.Leather.equipped).toBe(false);
			expect(next.armor).toEqual(armor);
		});

		it("toggles non-armor items without touching armor", () => {
			const armor = { ...chainMail, equipped: true };
			const sword: Item = {
				name: "Sword",
				rarity: "Common",
				equipped: false,
			};
			const original = makeSheetCharacter({
				equipment: {
					"Chain Mail": armor,
					Sword: sword,
				},
				armor,
			});
			const next = applyCharacterCommand(original, {
				type: "setItemEquipped",
				key: "Sword",
				equipped: true,
			});

			expect(next.equipment.Sword.equipped).toBe(true);
			expect(next.equipment["Chain Mail"].equipped).toBe(true);
			expect(next.armor).toEqual(armor);
			expect(original.equipment.Sword.equipped).toBe(false);
		});

		it("throws ITEM_NOT_FOUND for an unknown key", () => {
			expectCommandError(
				makeSheetCharacter(),
				{ type: "setItemEquipped", key: "Missing", equipped: true },
				"ITEM_NOT_FOUND",
			);
		});
	});

	describe("addFeat", () => {
		it("adds a feat and applies ability increases without mutating the original", () => {
			const original = makeSheetCharacter({
				level: 4,
				baseStats: {
					strength: 10,
					dexterity: 10,
					constitution: 10,
					intelligence: 10,
					wisdom: 10,
					charisma: 10,
				},
			});
			const snapshot = structuredClone(original);
			const next = applyCharacterCommand(original, {
				type: "addFeat",
				featName: "Ability Score Improvement",
				abilityPicks: { dexterity: 2 },
			});

			expect(next.baseStats.dexterity).toBe(12);
			expect(next.feats?.["Ability Score Improvement"]?.name).toBe(
				"Ability Score Improvement",
			);
			expect(original).toEqual(snapshot);
		});

		it("adds repeatable feat copies under suffixed keys", () => {
			const base = makeSheetCharacter({ level: 4 });
			const first = applyCharacterCommand(base, {
				type: "addFeat",
				featName: "Ability Score Improvement",
				abilityPicks: { dexterity: 2 },
			});
			const second = applyCharacterCommand(first, {
				type: "addFeat",
				featName: "Ability Score Improvement",
				abilityPicks: { strength: 2 },
			});

			expect(second.feats?.["Ability Score Improvement (2)"]?.name).toBe(
				"Ability Score Improvement",
			);
			expect(second.baseStats.dexterity).toBe(12);
			expect(second.baseStats.strength).toBe(12);
		});

		it("applies and reverses CON hit point adjustments", () => {
			const original = makeSheetCharacter({
				level: 4,
				baseStats: {
					strength: 10,
					dexterity: 10,
					constitution: 10,
					intelligence: 10,
					wisdom: 10,
					charisma: 10,
				},
				hitPoints: { current: 20, max: 24, temporary: 0 },
			});
			const added = applyCharacterCommand(original, {
				type: "addFeat",
				featName: "Ability Score Improvement",
				abilityPicks: { constitution: 2 },
			});
			expect(added.hitPoints).toEqual({ current: 24, max: 28, temporary: 0 });

			const removed = applyCharacterCommand(added, {
				type: "removeFeat",
				featKey: "Ability Score Improvement",
			});
			expect(removed.hitPoints).toEqual({ current: 20, max: 24, temporary: 0 });
			expect(removed.baseStats.constitution).toBe(10);
		});

		it("throws CharacterCommandError for invalid feat additions", () => {
			const original = makeSheetCharacter({ level: 4 });
			expectCommandError(
				original,
				{ type: "addFeat", featName: "Nonexistent Feat" },
				"INVALID_FEAT",
			);
			expectCommandError(
				original,
				{
					type: "addFeat",
					featName: "Ability Score Improvement",
					abilityPicks: { dexterity: 3 },
				},
				"INVALID_FEAT",
			);
			expectCommandError(
				original,
				{ type: "addFeat", featName: "" },
				"INVALID_FEAT_NAME",
			);
			expectCommandError(
				original,
				{
					type: "addFeat",
					featName: "Ability Score Improvement",
					abilityPicks: [],
				},
				"INVALID_ABILITY_PICKS",
			);

			const withAlert = applyCharacterCommand(original, {
				type: "addFeat",
				featName: "Alert",
			});
			expectCommandError(
				withAlert,
				{ type: "addFeat", featName: "Alert" },
				"INVALID_FEAT",
			);
		});
	});

	describe("removeFeat", () => {
		it("removes the exact feat key and restores ability increases", () => {
			const original = makeSheetCharacter({ level: 4 });
			const first = applyCharacterCommand(original, {
				type: "addFeat",
				featName: "Ability Score Improvement",
				abilityPicks: { dexterity: 2 },
			});
			const second = applyCharacterCommand(first, {
				type: "addFeat",
				featName: "Ability Score Improvement",
				abilityPicks: { strength: 2 },
			});
			const snapshot = structuredClone(second);
			const next = applyCharacterCommand(second, {
				type: "removeFeat",
				featKey: "Ability Score Improvement (2)",
			});

			expect(next.feats?.["Ability Score Improvement (2)"]).toBeUndefined();
			expect(next.feats?.["Ability Score Improvement"]).toBeDefined();
			expect(next.baseStats.strength).toBe(10);
			expect(next.baseStats.dexterity).toBe(12);
			expect(second).toEqual(snapshot);
		});

		it("throws CharacterCommandError for missing or invalid keys", () => {
			expectCommandError(
				makeSheetCharacter(),
				{ type: "removeFeat", featKey: "Alert" },
				"FEAT_NOT_FOUND",
			);
			expectCommandError(
				makeSheetCharacter(),
				{ type: "removeFeat", featKey: "" },
				"INVALID_FEAT_KEY",
			);
		});
	});

	describe("feature commands", () => {
		function featureCharacter(): Character {
			return makeSheetCharacter({
				features: {
					"Stroke of Luck": makeFeature("Stroke of Luck", {
						charges: 2,
					}),
					"Sneak Attack": makeFeature("Sneak Attack"),
				},
			});
		}

		it("uses, restores, and recharges feature charges without mutating input", () => {
			const original = featureCharacter();
			const snapshot = structuredClone(original);

			const used = applyCharacterCommand(original, {
				type: "useFeatureCharge",
				featureKey: "Stroke of Luck",
			});
			expect(used.features?.["Stroke of Luck"].chargesUsed).toBe(1);
			expect(original).toEqual(snapshot);

			const full = applyCharacterCommand(used, {
				type: "useFeatureCharge",
				featureKey: "Stroke of Luck",
			});
			expect(full.features?.["Stroke of Luck"].chargesUsed).toBe(2);

			const restored = applyCharacterCommand(full, {
				type: "restoreFeatureCharge",
				featureKey: "Stroke of Luck",
			});
			expect(restored.features?.["Stroke of Luck"].chargesUsed).toBe(1);

			const recharged = applyCharacterCommand(restored, {
				type: "rechargeFeature",
				featureKey: "Stroke of Luck",
			});
			expect(recharged.features?.["Stroke of Luck"].chargesUsed).toBe(0);
			expect(full.features?.["Stroke of Luck"].chargesUsed).toBe(2);
		});

		it("toggles usedThisTurn", () => {
			const original = featureCharacter();
			const used = applyCharacterCommand(original, {
				type: "setFeatureUsedThisTurn",
				featureKey: "Sneak Attack",
				usedThisTurn: true,
			});
			expect(used.features?.["Sneak Attack"].usedThisTurn).toBe(true);
			expect(original.features?.["Sneak Attack"].usedThisTurn).toBeUndefined();

			const cleared = applyCharacterCommand(used, {
				type: "setFeatureUsedThisTurn",
				featureKey: "Sneak Attack",
				usedThisTurn: false,
			});
			expect(cleared.features?.["Sneak Attack"].usedThisTurn).toBe(false);
		});

		it("throws command errors for invalid feature actions", () => {
			const original = featureCharacter();
			expectCommandError(
				original,
				{ type: "useFeatureCharge", featureKey: "Sneak Attack" },
				"FEATURE_HAS_NO_CHARGES",
			);
			expectCommandError(
				original,
				{ type: "useFeatureCharge", featureKey: "Missing" },
				"FEATURE_NOT_FOUND",
			);
			expectCommandError(
				original,
				{
					type: "setFeatureUsedThisTurn",
					featureKey: "Sneak Attack",
					usedThisTurn: "yes",
				},
				"INVALID_USED_THIS_TURN",
			);
			expect(original.features?.["Sneak Attack"].usedThisTurn).toBeUndefined();
		});
	});

	describe("spell commands", () => {
		const shield = { name: "Shield", level: SpellLevel.First } as Spell;

		function spellCharacter(
			overrides: Partial<CharacterSpellcasting> = {},
		): Character {
			return makeSheetCharacter({
				spellcasting: {
					spells: {
						Shield: {
							spell: shield,
							source: "Feat",
							ability: statName.Charisma,
						},
					},
					leveledSlots: { 1: { used: 0, max: 2 } },
					pactSlots: { slotLevel: 1, max: 1, used: 0 },
					...overrides,
				},
			});
		}

		it("casts a spell, decrementing slots on a copy", () => {
			const original = spellCharacter();
			const snapshot = structuredClone(original);
			const next = applyCharacterCommand(original, {
				type: "castSpell",
				method: "slots",
				spellName: "Shield",
				castLevel: 1,
			});

			expect(next.spellcasting?.leveledSlots?.[1].used).toBe(1);
			expect(original).toEqual(snapshot);
			expect(next.spellcasting).not.toBe(original.spellcasting);
		});

		it("returns SPELL_CAST_FAILED for an invalid spell and leaves input unchanged", () => {
			const original = spellCharacter();
			const snapshot = structuredClone(original);
			expectCommandError(
				original,
				{
					type: "castSpell",
					method: "slots",
					spellName: "Missing",
					castLevel: 1,
				},
				"SPELL_CAST_FAILED",
			);
			expect(original).toEqual(snapshot);
		});

		it("restores leveled and pact slots on copies", () => {
			const original = spellCharacter({
				leveledSlots: { 1: { used: 2, max: 2 } },
				pactSlots: { slotLevel: 1, max: 1, used: 1 },
			});
			const snapshot = structuredClone(original);

			const restored = applyCharacterCommand(original, {
				type: "restoreSpellSlot",
				slotLevel: 1,
			});
			expect(restored.spellcasting?.leveledSlots?.[1].used).toBe(1);
			expect(restored.spellcasting).not.toBe(original.spellcasting);
			expect(original).toEqual(snapshot);

			const restoredPact = applyCharacterCommand(original, {
				type: "restorePactSpellSlot",
			});
			expect(restoredPact.spellcasting?.pactSlots?.used).toBe(0);
			expect(restoredPact.spellcasting).not.toBe(original.spellcasting);
			expect(original).toEqual(snapshot);
		});
	});

	it("throws UNSUPPORTED_COMMAND for commands not yet implemented", () => {
		expectCommandError(
			makeSheetCharacter(),
			{ type: "doesNotExist" },
			"UNSUPPORTED_COMMAND",
		);
	});

	it("never mutates the original character or nested fields across commands", () => {
		const original = makeSheetCharacter();
		const originalHitPoints = original.hitPoints;
		const originalHitDice = original.hitDice;
		const originalDeathSaves = original.deathSaves;
		const originalCurrency = original.currency;
		const originalTraits = original.personalityTraits;
		const snapshot = structuredClone(original);
		const commands: CharacterCommand[] = [
			{ type: "setNotes", notes: "changed" },
			{ type: "setProfile", name: "Rook", alignment: "Neutral Good", experiencePoints: 5 },
			{ type: "setHitPoints", current: 1, max: 30, temporary: 7 },
			{ type: "damage", amount: 4 },
			{ type: "heal", amount: 2 },
			{ type: "setHitDice", diceType: "d8", total: 6, used: 3 },
			{ type: "setDeathSaves", successes: 1, failures: 1, isStabilized: true },
			{ type: "setCurrency", currency: { gold: 3 } },
			{ type: "setTextField", field: "flaws", value: ["reckless"] },
			{ type: "addFeat", featName: "Alert" },
		];

		for (const command of commands) {
			applyCharacterCommand(original, command);
			expect(original).toEqual(snapshot);
		}
		expect(original.hitPoints).toBe(originalHitPoints);
		expect(original.hitDice).toBe(originalHitDice);
		expect(original.deathSaves).toBe(originalDeathSaves);
		expect(original.currency).toBe(originalCurrency);
		expect(original.personalityTraits).toBe(originalTraits);
	});

	it("each command returns a new top-level character", () => {
		const original = makeSheetCharacter();
		const next = applyCharacterCommand(original, {
			type: "setHitPoints",
			current: 10,
		});
		expect(next).not.toBe(original);
		expect(next.hitPoints).not.toBe(original.hitPoints);
		expect(next.skills).toBe(original.skills);
	});
});

describe("levelUp command", () => {
	it("levels up the primary class without mutating the input", () => {
		const original = makeSheetCharacter({
			level: 1,
			classes: [{ class: "Rogue", level: 1 }],
			hitPoints: { current: 10, max: 10, temporary: 0 },
			hitDice: { d8: { total: 1, used: 0 } },
		});
		const snapshot = structuredClone(original);
		const next = applyCharacterCommand(original, {
			type: "levelUp",
			decisions: { hp: { mode: "average" } },
		});

		expect(next.level).toBe(2);
		expect(next.classes[0].level).toBe(2);
		expect(next.hitPoints.max).toBe(15);
		expect(next.hitDice.d8.total).toBe(2);
		expect(original).toEqual(snapshot);
	});

	it("rejects non-object decisions with INVALID_LEVEL_UP", () => {
		const original = makeSheetCharacter({
			classes: [{ class: "Rogue", level: 1 }],
		});
		expectCommandError(
			original,
			{ type: "levelUp", decisions: null },
			"INVALID_LEVEL_UP",
		);
		expectCommandError(
			original,
			{ type: "levelUp", decisions: [] },
			"INVALID_LEVEL_UP",
		);
		expectCommandError(
			original,
			{ type: "levelUp", decisions: "average" },
			"INVALID_LEVEL_UP",
		);
	});

	it("wraps level-up rule errors with INVALID_LEVEL_UP", () => {
		const original = makeSheetCharacter({ classes: [] });
		let thrown: unknown;
		try {
			applyCharacterCommand(original, {
				type: "levelUp",
				decisions: { hp: { mode: "average" } },
			});
		} catch (error) {
			thrown = error;
		}
		expect(thrown).toBeInstanceOf(CharacterCommandError);
		expect((thrown as CharacterCommandError).code).toBe("INVALID_LEVEL_UP");
		expect((thrown as Error).message).toBe("Character has no class");
	});
});
