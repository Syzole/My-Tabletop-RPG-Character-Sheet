import { describe, expect, it } from "vitest";
import type { Character } from "@/types/character";
import type { FeatAbilityOption, FeatMetadata } from "@/types/feat";
import { addFeat, removeFeat, toggleAbilityPick } from "@/utils/feats";
import { makeCharacter, makeFeature } from "./fixtures";

const baseStats = {
	strength: 10,
	dexterity: 10,
	constitution: 10,
	intelligence: 10,
	wisdom: 10,
	charisma: 10,
};

function makeFeatCharacter(overrides: Partial<Character> = {}): Character {
	return makeCharacter({
		level: 4,
		baseStats: { ...baseStats },
		hitPoints: { current: 20, max: 24, temporary: 2 },
		...overrides,
	});
}

function appliedIncreases(character: Character, featKey: string) {
	return (character.feats?.[featKey]?.metadata as FeatMetadata | undefined)
		?.appliedAbilityIncreases;
}

describe("addFeat", () => {
	it("adds a repeatable feat under its name with ability increases recorded", () => {
		const original = makeFeatCharacter();
		const next = addFeat(original, "Ability Score Improvement", {
			dexterity: 2,
		});

		expect(next.baseStats.dexterity).toBe(12);
		expect(next.baseStats.strength).toBe(10);
		expect(next.feats?.["Ability Score Improvement"]?.name).toBe(
			"Ability Score Improvement",
		);
		expect(appliedIncreases(next, "Ability Score Improvement")).toEqual({
			dexterity: 2,
		});
		expect(next.hitPoints).toEqual(original.hitPoints);
	});

	it("adds a second repeatable copy under a deterministic suffixed key", () => {
		const first = addFeat(makeFeatCharacter(), "Ability Score Improvement", {
			dexterity: 2,
		});
		const second = addFeat(first, "Ability Score Improvement", {
			strength: 2,
		});

		expect(second.feats?.["Ability Score Improvement (2)"]?.name).toBe(
			"Ability Score Improvement",
		);
		expect(second.feats?.["Ability Score Improvement"]?.name).toBe(
			"Ability Score Improvement",
		);
		expect(second.baseStats.dexterity).toBe(12);
		expect(second.baseStats.strength).toBe(12);
		expect(appliedIncreases(second, "Ability Score Improvement")).toEqual({
			dexterity: 2,
		});
		expect(appliedIncreases(second, "Ability Score Improvement (2)")).toEqual({
			strength: 2,
		});
	});

	it("reuses the first free suffix when an earlier copy was removed", () => {
		const first = addFeat(makeFeatCharacter(), "Skilled");
		const second = addFeat(first, "Skilled");
		const third = addFeat(second, "Skilled");
		expect(third.feats?.["Skilled (3)"]?.name).toBe("Skilled");

		const removed = removeFeat(third, "Skilled (2)");
		const again = addFeat(removed, "Skilled");
		expect(again.feats?.["Skilled (2)"]?.name).toBe("Skilled");
		expect(again.feats?.["Skilled"]).toBeDefined();
		expect(again.feats?.["Skilled (3)"]).toBeDefined();
	});

	it("rejects duplicates of non-repeatable feats", () => {
		const once = addFeat(makeFeatCharacter(), "Alert");

		expect(() => addFeat(once, "Alert")).toThrow(/already owned/i);
	});

	it("rejects a non-repeatable duplicate even when owned under a suffixed key", () => {
		const character = makeFeatCharacter({
			feats: { "Alert (2)": makeFeature("Alert") },
		});

		expect(() => addFeat(character, "Alert")).toThrow(/already owned/i);
	});

	it.each([
		[{ strength: 3 }],
		[{ strength: 1, dexterity: 2 }],
		[{ strength: 1, dexterity: 1, wisdom: 1 }],
		[{}],
	])("rejects invalid ability picks %o", (picks) => {
		expect(() =>
			addFeat(makeFeatCharacter(), "Ability Score Improvement", picks),
		).toThrow();
	});

	it("rejects an ability increase above 20", () => {
		const character = makeFeatCharacter({
			baseStats: { ...baseStats, dexterity: 19 },
		});

		expect(() =>
			addFeat(character, "Ability Score Improvement", { dexterity: 2 }),
		).toThrow(/above 20/i);
	});

	it("rejects ability picks on a feat without ability increases", () => {
		expect(() =>
			addFeat(makeFeatCharacter(), "Archery", { dexterity: 1 }),
		).toThrow(/does not increase ability scores/i);
	});

	it("rejects unknown feats", () => {
		expect(() => addFeat(makeFeatCharacter(), "Nonexistent Feat")).toThrow(
			/unknown feat/i,
		);
	});

	it("does not mutate the input character", () => {
		const original = makeFeatCharacter();
		const snapshot = structuredClone(original);

		addFeat(original, "Ability Score Improvement", { constitution: 2 });

		expect(original).toEqual(snapshot);
	});
});

describe("CON hit point adjustment", () => {
	it("adds deltaModifier * level to max and current HP for a CON increase", () => {
		const original = makeFeatCharacter({
			level: 4,
			baseStats: { ...baseStats, constitution: 10 },
			hitPoints: { current: 20, max: 24, temporary: 2 },
		});
		const next = addFeat(original, "Ability Score Improvement", {
			constitution: 2,
		});

		expect(next.baseStats.constitution).toBe(12);
		expect(next.hitPoints).toEqual({
			current: 24,
			max: 28,
			temporary: 2,
		});
	});

	it("reverses the CON HP increase when the feat is removed", () => {
		const original = makeFeatCharacter({
			level: 4,
			baseStats: { ...baseStats, constitution: 10 },
			hitPoints: { current: 20, max: 24, temporary: 2 },
		});
		const withFeat = addFeat(original, "Ability Score Improvement", {
			constitution: 2,
		});
		const removed = removeFeat(withFeat, "Ability Score Improvement");

		expect(removed.baseStats.constitution).toBe(10);
		expect(removed.hitPoints).toEqual(original.hitPoints);
		expect(removed.feats?.["Ability Score Improvement"]).toBeUndefined();
	});

	it("clamps current HP to 0 when reversing CON HP loss would drop below 0", () => {
		const withFeat = addFeat(
			makeFeatCharacter({
				level: 4,
				baseStats: { ...baseStats, constitution: 10 },
				hitPoints: { current: 20, max: 24, temporary: 0 },
			}),
			"Ability Score Improvement",
			{ constitution: 2 },
		);
		const low = { ...withFeat, hitPoints: { ...withFeat.hitPoints, current: 1 } };
		const removed = removeFeat(low, "Ability Score Improvement");

		expect(removed.hitPoints).toEqual({
			current: 0,
			max: 24,
			temporary: 0,
		});
	});

	it("clamps max HP at minimum 1 when reversing CON HP loss", () => {
		const character = makeFeatCharacter({
			level: 10,
			baseStats: { ...baseStats, constitution: 12 },
			hitPoints: { current: 5, max: 5, temporary: 0 },
			feats: {
				"Ability Score Improvement": makeFeature("Ability Score Improvement", {
					metadata: {
						category: "General",
						repeatable: true,
						appliedAbilityIncreases: { constitution: 2 },
					},
				}),
			},
		});
		const removed = removeFeat(character, "Ability Score Improvement");

		expect(removed.hitPoints.max).toBe(1);
		expect(removed.hitPoints.current).toBe(0);
	});

	it("does not change HP for non-CON ability increases", () => {
		const original = makeFeatCharacter();
		const next = addFeat(original, "Ability Score Improvement", {
			dexterity: 2,
		});

		expect(next.hitPoints).toBe(original.hitPoints);
		expect(next.hitPoints).toEqual(original.hitPoints);
	});

	it("does not change HP when CON increases without changing its modifier", () => {
		const original = makeFeatCharacter({
			level: 4,
			baseStats: { ...baseStats, constitution: 12 },
		});
		const next = addFeat(original, "Ability Score Improvement", {
			constitution: 1,
			dexterity: 1,
		});

		expect(next.baseStats.constitution).toBe(13);
		expect(next.hitPoints).toBe(original.hitPoints);
	});
});

describe("removeFeat", () => {
	it("removes the exact suffixed copy and restores only its ability increases", () => {
		const first = addFeat(makeFeatCharacter(), "Ability Score Improvement", {
			dexterity: 2,
		});
		const second = addFeat(first, "Ability Score Improvement", {
			strength: 2,
		});
		const removed = removeFeat(second, "Ability Score Improvement (2)");

		expect(removed.feats?.["Ability Score Improvement (2)"]).toBeUndefined();
		expect(removed.feats?.["Ability Score Improvement"]).toBeDefined();
		expect(removed.baseStats.strength).toBe(10);
		expect(removed.baseStats.dexterity).toBe(12);
		expect(appliedIncreases(removed, "Ability Score Improvement")).toEqual({
			dexterity: 2,
		});
	});

	it("returns the character unchanged when the key is not owned", () => {
		const original = makeFeatCharacter();

		expect(removeFeat(original, "Alert")).toBe(original);
	});

	it("removes only the CON HP delta of the removed copy", () => {
		const first = addFeat(
			makeFeatCharacter({
				level: 4,
				baseStats: { ...baseStats, constitution: 10 },
				hitPoints: { current: 20, max: 24, temporary: 0 },
			}),
			"Ability Score Improvement",
			{ constitution: 2 },
		);
		const second = addFeat(first, "Ability Score Improvement", {
			dexterity: 2,
		});
		expect(second.hitPoints).toEqual({ current: 24, max: 28, temporary: 0 });

		const removed = removeFeat(second, "Ability Score Improvement (2)");
		expect(removed.baseStats.dexterity).toBe(10);
		expect(removed.baseStats.constitution).toBe(12);
		expect(removed.hitPoints).toEqual({ current: 24, max: 28, temporary: 0 });
	});
});

describe("toggleAbilityPick", () => {
	const six = [ "strength", "dexterity", "constitution", "intelligence", "wisdom", "charisma" ] as const;
	const plusTwo: FeatAbilityOption = { from: [ ...six ], amount: 2, count: 1, max: 20 };
	const plusOne: FeatAbilityOption = { from: [ ...six ], amount: 1, count: 2, max: 20 };

	it("replaces the single choice for a +2 option", () => {
		expect(toggleAbilityPick(plusTwo, { dexterity: 2 }, "strength")).toEqual({ strength: 2 });
	});

	it("toggles off a selected choice", () => {
		expect(toggleAbilityPick(plusTwo, { dexterity: 2 }, "dexterity")).toEqual({});
	});

	it("allows up to two distinct choices for a +1/+1 option", () => {
		expect(toggleAbilityPick(plusOne, { dexterity: 1 }, "constitution")).toEqual({
			dexterity: 1,
			constitution: 1,
		});
	});

	it("ignores a third choice once two are selected", () => {
		expect(toggleAbilityPick(plusOne, { dexterity: 1, constitution: 1 }, "wisdom")).toEqual({
			dexterity: 1,
			constitution: 1,
		});
	});
});
