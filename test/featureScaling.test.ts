import { describe, expect, it } from "vitest";
import { makeFeature } from "./fixtures";
import { DamageType } from "@/types/damage";
import { resolveFeatureScaling } from "@/utils/featureScaling";

const sneakAttack = makeFeature("Sneak Attack", {
	damage: { diceCount: 1, diceValue: 6, type: DamageType.Piercing },
	scaling: {
		levels: {
			1: { damage: { diceCount: 1, diceValue: 6 } },
			5: { damage: { diceCount: 3, diceValue: 6 } },
			11: { damage: { diceCount: 6, diceValue: 6 } },
		},
	},
});

describe("resolveFeatureScaling", () => {
	it("returns the feature unchanged when it has no scaling", () => {
		const feature = makeFeature("Darkvision");
		expect(resolveFeatureScaling(feature, 5)).toBe(feature);
	});

	it("applies the highest tier at or below the class level", () => {
		expect(resolveFeatureScaling(sneakAttack, 1).damage).toEqual({
			diceCount: 1,
			diceValue: 6,
			type: DamageType.Piercing,
		});
		expect(resolveFeatureScaling(sneakAttack, 4).damage?.diceCount).toBe(1);
		expect(resolveFeatureScaling(sneakAttack, 5).damage?.diceCount).toBe(3);
		expect(resolveFeatureScaling(sneakAttack, 20).damage?.diceCount).toBe(6);
	});

	it("keeps the base damage type when the tier omits it", () => {
		expect(resolveFeatureScaling(sneakAttack, 5).damage?.type).toBe(DamageType.Piercing);
	});

	it("applies tier charges without mutating the input", () => {
		const feature = makeFeature("Breath", {
			charges: 1,
			scaling: { levels: { 1: { charges: 1 }, 5: { charges: 2 } } },
		});
		const resolved = resolveFeatureScaling(feature, 5);
		expect(resolved.charges).toBe(2);
		expect(feature.charges).toBe(1);
	});

	it("returns the feature unchanged below the first tier", () => {
		const feature = makeFeature("Late Bloomer", {
			scaling: { levels: { 5: { charges: 2 } } },
		});
		expect(resolveFeatureScaling(feature, 4)).toBe(feature);
	});
});
