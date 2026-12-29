import { describe, expect, it } from "vitest";
import { makeFeature } from "./fixtures";
import {
	cloneFeatureInstance,
	getUnlockedFeaturesByLevel,
	grantUnlockedFeatures,
	isFeatureUnlockedAtLevel,
} from "@/utils/featureUnlocks";

describe("isFeatureUnlockedAtLevel", () => {
	it("treats features without unlocksAtLevel as always unlocked", () => {
		expect(isFeatureUnlockedAtLevel(makeFeature("Darkvision"), 1)).toBe(true);
	});

	it("unlocks gated features at their threshold", () => {
		const feature = makeFeature("Radiant Soul", { unlocksAtLevel: 3 });
		expect(isFeatureUnlockedAtLevel(feature, 2)).toBe(false);
		expect(isFeatureUnlockedAtLevel(feature, 3)).toBe(true);
	});
});

describe("cloneFeatureInstance", () => {
	it("deep-clones the feature and initializes chargesUsed", () => {
		const catalog = makeFeature("Lucky", { charges: 3 });
		const clone = cloneFeatureInstance(catalog);

		expect(clone).toEqual({ ...catalog, chargesUsed: 0 });
		expect(clone).not.toBe(catalog);
		clone.chargesUsed = 2;
		expect(catalog.chargesUsed).toBeUndefined();
	});

	it("preserves an existing chargesUsed value", () => {
		const feature = makeFeature("Lucky", { charges: 3, chargesUsed: 1 });
		expect(cloneFeatureInstance(feature).chargesUsed).toBe(1);
	});
});

describe("getUnlockedFeaturesByLevel", () => {
	it("filters out locked features and handles missing maps", () => {
		const all = {
			Darkvision: makeFeature("Darkvision"),
			"Radiant Soul": makeFeature("Radiant Soul", { unlocksAtLevel: 3 }),
		};

		expect(Object.keys(getUnlockedFeaturesByLevel(all, 1))).toEqual(["Darkvision"]);
		expect(getUnlockedFeaturesByLevel(all, 3)["Radiant Soul"]).toBe(all["Radiant Soul"]);
		expect(getUnlockedFeaturesByLevel(undefined, 1)).toEqual({});
	});
});

describe("grantUnlockedFeatures", () => {
	const available = {
		Darkvision: makeFeature("Darkvision"),
		"Radiant Soul": makeFeature("Radiant Soul", { unlocksAtLevel: 3 }),
	};

	it("grants only unlocked features as clones", () => {
		const at1 = grantUnlockedFeatures({}, available, 1);
		expect(Object.keys(at1.features)).toEqual(["Darkvision"]);
		expect(at1.newlyUnlocked).toEqual(["Darkvision"]);
		expect(at1.features.Darkvision).not.toBe(available.Darkvision);
	});

	it("keeps existing owned features untouched and reports new unlocks", () => {
		const at1 = grantUnlockedFeatures({}, available, 1);
		const at3 = grantUnlockedFeatures(at1.features, available, 3);

		expect(at3.features.Darkvision).toBe(at1.features.Darkvision);
		expect(at3.features["Radiant Soul"]).toBeDefined();
		expect(at3.newlyUnlocked).toEqual(["Radiant Soul"]);
		expect(at3.features["Radiant Soul"]).not.toBe(available["Radiant Soul"]);
	});
});
