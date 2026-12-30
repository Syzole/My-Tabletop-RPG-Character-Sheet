import { describe, expect, it } from "vitest";
import type { Character } from "@/types/character";
import type { Feature } from "@/types/feature";
import type { Item } from "@/types/item";
import { makeCharacter, makeFeature } from "./fixtures";
import {
	rechargeFeature,
	restoreFeatureCharge,
	setFeatureUsedThisTurn,
	updateOwnedFeature,
	useFeatureCharge,
} from "@/utils/feature";
import { updateFeatureInSources } from "@/constants/featureSources";

function withClassFeature(key: string, feature: Feature): Character {
	return makeCharacter({ features: { [key]: feature } });
}

describe("feature charge helpers", () => {
	it("useFeatureCharge increments chargesUsed and treats missing chargesUsed as 0", () => {
		const original = withClassFeature(
			"Stroke of Luck",
			makeFeature("Stroke of Luck", { charges: 2 }),
		);
		const snapshot = structuredClone(original);

		const next = useFeatureCharge(original, "Stroke of Luck");

		expect(next.features?.["Stroke of Luck"].chargesUsed).toBe(1);
		expect(original).toEqual(snapshot);
		expect(next).not.toBe(original);
		expect(next.features).not.toBe(original.features);

		const second = useFeatureCharge(next, "Stroke of Luck");
		expect(second.features?.["Stroke of Luck"].chargesUsed).toBe(2);
	});

	it("useFeatureCharge rejects features with no charges, exhausted charges, and unknown keys", () => {
		const noCharges = withClassFeature(
			"Uncanny Dodge",
			makeFeature("Uncanny Dodge", { chargesUsed: 0 }),
		);
		expect(() => useFeatureCharge(noCharges, "Uncanny Dodge")).toThrow();

		const exhausted = withClassFeature(
			"Stroke of Luck",
			makeFeature("Stroke of Luck", { charges: 1, chargesUsed: 1 }),
		);
		expect(() => useFeatureCharge(exhausted, "Stroke of Luck")).toThrow();
		expect(() => useFeatureCharge(exhausted, "Missing")).toThrow();
	});

	it("restoreFeatureCharge decrements chargesUsed and floors at 0", () => {
		const atTwo = withClassFeature(
			"Stroke of Luck",
			makeFeature("Stroke of Luck", { charges: 2, chargesUsed: 2 }),
		);
		const snapshot = structuredClone(atTwo);

		const atOne = restoreFeatureCharge(atTwo, "Stroke of Luck");
		expect(atOne.features?.["Stroke of Luck"].chargesUsed).toBe(1);
		expect(atTwo).toEqual(snapshot);

		const atZero = restoreFeatureCharge(
			atOne,
			"Stroke of Luck",
		);
		expect(atZero.features?.["Stroke of Luck"].chargesUsed).toBe(0);

		const stillZero = restoreFeatureCharge(atZero, "Stroke of Luck");
		expect(stillZero.features?.["Stroke of Luck"].chargesUsed).toBe(0);
		expect(stillZero).not.toBe(atZero);
		expect(() => restoreFeatureCharge(atZero, "Missing")).toThrow();
	});

	it("rechargeFeature resets chargesUsed to 0", () => {
		const original = withClassFeature(
			"Stroke of Luck",
			makeFeature("Stroke of Luck", { charges: 2, chargesUsed: 2 }),
		);
		const snapshot = structuredClone(original);

		const next = rechargeFeature(original, "Stroke of Luck");

		expect(next.features?.["Stroke of Luck"].chargesUsed).toBe(0);
		expect(original).toEqual(snapshot);
		expect(next).not.toBe(original);
	});

	it("setFeatureUsedThisTurn sets true and false without mutating input", () => {
		const original = withClassFeature(
			"Sneak Attack",
			makeFeature("Sneak Attack"),
		);
		const snapshot = structuredClone(original);

		const used = setFeatureUsedThisTurn(original, "Sneak Attack", true);
		expect(used.features?.["Sneak Attack"].usedThisTurn).toBe(true);
		expect(original).toEqual(snapshot);

		const cleared = setFeatureUsedThisTurn(used, "Sneak Attack", false);
		expect(cleared.features?.["Sneak Attack"].usedThisTurn).toBe(false);
		expect(used.features?.["Sneak Attack"].usedThisTurn).toBe(true);
	});
});

describe("updateOwnedFeature", () => {
	it("updates a suffixed class feature key and preserves its catalog key", () => {
		const original = withClassFeature(
			"Expertise (Level 6)",
			makeFeature("Expertise", {
				source: "Rogue",
				selection: new Set(["Stealth"]),
			}),
		);
		const snapshot = structuredClone(original);

		const next = updateOwnedFeature(original, "Expertise (Level 6)", (feature) => ({
			...feature,
			selection: new Set([...(feature.selection ?? []), "Perception"]),
		}));

		expect(next.features?.["Expertise (Level 6)"].name).toBe("Expertise");
		expect(next.features?.["Expertise (Level 6)"].selection).toEqual(
			new Set(["Stealth", "Perception"]),
		);
		expect(next.features).not.toHaveProperty("Expertise");
		expect(original).toEqual(snapshot);
		expect(next.features).not.toBe(original.features);
	});

	it("updates owned race, background, feat, and item-granted features", () => {
		const ring: Item = {
			name: "Ring of Luck",
			rarity: "Rare",
			grantsFeatures: {
				"Ring Luck": makeFeature("Ring Luck", { charges: 1, chargesUsed: 0 }),
			},
		};
		const original = makeCharacter({
			race: {
				features: {
					Darkvision: makeFeature("Darkvision", { source: "Race" }),
				},
			} as unknown as Character["race"],
			backgroundFeatures: {
				"Background Feature": makeFeature("Background Feature", {
					source: "Background",
				}),
			},
			feats: {
				"Lucky": makeFeature("Lucky", { charges: 3, chargesUsed: 0 }),
			},
			equipment: {
				Ring: ring,
				Other: { name: "Other", rarity: "Common" },
			},
		});
		const snapshot = structuredClone(original);

		const race = updateOwnedFeature(original, "Darkvision", (f) => ({
			...f,
			usedThisTurn: true,
		}));
		expect(race.race.features?.Darkvision.usedThisTurn).toBe(true);
		expect(race.race.features).not.toBe(original.race.features);

		const background = updateOwnedFeature(original, "Background Feature", (f) => ({
			...f,
			usedThisTurn: true,
		}));
		expect(background.backgroundFeatures?.["Background Feature"].usedThisTurn).toBe(
			true,
		);
		expect(background.backgroundFeatures).not.toBe(original.backgroundFeatures);

		const feat = useFeatureCharge(original, "Lucky");
		expect(feat.feats?.Lucky.chargesUsed).toBe(1);
		expect(feat.feats).not.toBe(original.feats);

		const item = useFeatureCharge(original, "Ring Luck");
		expect(item.equipment.Ring.grantsFeatures?.["Ring Luck"].chargesUsed).toBe(1);
		expect(item.equipment).not.toBe(original.equipment);
		expect(item.equipment.Ring).not.toBe(original.equipment.Ring);
		expect(item.equipment.Ring.grantsFeatures).not.toBe(ring.grantsFeatures);
		expect(item.equipment.Other).toBe(original.equipment.Other);

		expect(original).toEqual(snapshot);
	});

	it("updates armor-granted features", () => {
		const original = makeCharacter({
			armor: {
				name: "Helm",
				rarity: "Uncommon",
				armorClass: 12,
				type: "light",
				active: true,
				grantsFeatures: {
					"Helm Sight": makeFeature("Helm Sight", { charges: 1 }),
				},
			} as unknown as Character["armor"],
		});

		const next = useFeatureCharge(original, "Helm Sight");
		expect(
			next.armor?.grantsFeatures?.["Helm Sight"].chargesUsed,
		).toBe(1);
		expect(original.armor?.grantsFeatures?.["Helm Sight"].chargesUsed).toBeUndefined();
	});

	it("throws for missing feature keys", () => {
		expect(() =>
			updateOwnedFeature(makeCharacter(), "Missing", (feature) => feature),
		).toThrow();
	});
});

describe("updateFeatureInSources key awareness", () => {
	it("writes suffixed keys into their exact catalog entry", () => {
		const original = withClassFeature(
			"Ability Score Improvement (Level 8)",
			makeFeature("Ability Score Improvement", { source: "Rogue" }),
		);
		const updatedFeature: Feature = {
			...original.features!["Ability Score Improvement (Level 8)"],
			usedThisTurn: true,
		};

		const next = updateFeatureInSources(
			original,
			updatedFeature,
			"Ability Score Improvement (Level 8)",
		);

		expect(
			next.features?.["Ability Score Improvement (Level 8)"].usedThisTurn,
		).toBe(true);
		expect(next.features).not.toHaveProperty("Ability Score Improvement");
		expect(original.features?.["Ability Score Improvement (Level 8)"].usedThisTurn).toBeUndefined();
	});
});
