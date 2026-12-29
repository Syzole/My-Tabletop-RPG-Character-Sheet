import { describe, expect, it } from "vitest";
import type { Character } from "@/types/character";
import type { CharacterCommand } from "@/types/commands";
import { makeCharacter } from "./fixtures";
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

	it("throws UNSUPPORTED_COMMAND for commands not yet implemented", () => {
		expectCommandError(
			makeSheetCharacter(),
			{ type: "shortRest" },
			"UNSUPPORTED_COMMAND",
		);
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
