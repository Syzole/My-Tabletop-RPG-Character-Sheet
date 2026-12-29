import { describe, expect, it } from "vitest";
import { makeCharacter, makeFeature } from "./fixtures";
import { getModifiers, matchesCondition, resolveValueFrom } from "@/utils/modifiers";

describe("resolveValueFrom", () => {
	const character = makeCharacter({
		level: 5,
		baseStats: {
			strength: 10,
			dexterity: 16,
			constitution: 14,
			intelligence: 10,
			wisdom: 12,
			charisma: 8,
		},
	});

	it("reads nested numeric paths", () => {
		expect(resolveValueFrom(character, "baseStats.dexterity")).toBe(16);
		expect(resolveValueFrom(character, "level")).toBe(5);
		expect(resolveValueFrom(character, "baseStats.wisdom")).toBe(12);
	});

	it("derives proficiencyBonus from level", () => {
		expect(resolveValueFrom(character, "proficiencyBonus")).toBe(3);
	});

	it("returns null for missing or non-numeric paths", () => {
		expect(resolveValueFrom(character, "baseStats.missing")).toBeNull();
		expect(resolveValueFrom(character, "name")).toBeNull();
		expect(resolveValueFrom(character, "baseStats.dexterity.nope")).toBeNull();
	});
});

describe("matchesCondition", () => {
	it("matches when every condition field equals the context", () => {
		const context = { type: "attackRoll" as const, attackType: "ranged" as const };
		expect(matchesCondition({ attackType: "ranged" }, context)).toBe(true);
		expect(matchesCondition({ attackType: "melee" }, context)).toBe(false);
		expect(matchesCondition({}, context)).toBe(true);
	});
});

describe("getModifiers", () => {
	it("adds matching modifiers and ignores non-matching contexts", () => {
		const character = makeCharacter({
			level: 5,
			feats: {
				Archery: makeFeature("Archery", {
					modifiers: [
						{ target: "attackRoll", condition: { attackType: "ranged" }, value: 2 },
					],
				}),
			},
		});

		expect(getModifiers(character, { type: "attackRoll", attackType: "ranged" })).toBe(2);
		expect(getModifiers(character, { type: "attackRoll", attackType: "melee" })).toBeNull();
		expect(getModifiers(character, { type: "initiative" })).toBeNull();
	});

	it("sums additive modifiers and resolves dynamic values", () => {
		const character = makeCharacter({
			level: 5,
			baseStats: {
				strength: 10,
				dexterity: 16,
				constitution: 14,
				intelligence: 10,
				wisdom: 12,
				charisma: 8,
			},
			feats: {
				DexArmor: makeFeature("Dex Armor", {
					modifiers: [
						{ target: "ac", valueFrom: "baseStats.dexterity", valueTransform: "modifier" },
						{ target: "ac", value: 1 },
						{ target: "ac", valueFrom: "proficiencyBonus" },
					],
				}),
			},
		});

		// DEX 16 -> +3, plus static +1, plus level 5 proficiency +3
		expect(getModifiers(character, { type: "ac" })).toBe(7);
	});

	it("uses the highest override and lets it replace additive modifiers", () => {
		const character = makeCharacter({
			level: 5,
			feats: {
				First: makeFeature("First", {
					modifiers: [
						{ target: "ac", mode: "override", value: 13 },
						{ target: "ac", value: 2 },
					],
				}),
				Second: makeFeature("Second", {
					modifiers: [{ target: "ac", mode: "override", value: 15 }],
				}),
			},
		});

		expect(getModifiers(character, { type: "ac" })).toBe(15);
	});

	it("ignores features not yet unlocked at the character's level", () => {
		const feats = {
			Gated: makeFeature("Gated", {
				unlocksAtLevel: 3,
				modifiers: [{ target: "initiative", value: 5 }],
			}),
		};

		expect(
			getModifiers(makeCharacter({ level: 2, feats }), { type: "initiative" }),
		).toBeNull();
		expect(
			getModifiers(makeCharacter({ level: 3, feats }), { type: "initiative" }),
		).toBe(5);
	});

	it("skips modifiers whose valueFrom path cannot resolve", () => {
		const character = makeCharacter({
			feats: {
				Broken: makeFeature("Broken", {
					modifiers: [{ target: "initiative", valueFrom: "baseStats.missing" }],
				}),
			},
		});

		expect(getModifiers(character, { type: "initiative" })).toBeNull();
	});
});
