import { describe, expect, it } from "vitest";
import {
	CLASS_FEATURE_MAP,
	CLASS_STARTING_INFO,
	CLASS_SUBCLASS_LEVEL,
	SUBCLASS_FEATURE_MAP,
} from "@/constants/classData";
import { featureType, rechargeType } from "@/types/feature";

describe("classData", () => {
	it("applies Rogue feature overrides and Sneak Attack scaling", () => {
		const sneakAttack = CLASS_FEATURE_MAP.Rogue?.["Sneak Attack"];
		expect(sneakAttack?.type).toBe(featureType.Other);
		expect(sneakAttack?.scaling?.levels[1].damage).toEqual({
			diceCount: 1,
			diceValue: 6,
		});
		expect(sneakAttack?.scaling?.levels[19].damage).toEqual({
			diceCount: 10,
			diceValue: 6,
		});

		const strokeOfLuck = CLASS_FEATURE_MAP.Rogue?.["Stroke of Luck"];
		expect(strokeOfLuck?.charges).toBe(1);
		expect(strokeOfLuck?.recharge).toBe(rechargeType.Short);
	});

	it("includes Sorcerer catalogs and subclass level", () => {
		expect(CLASS_FEATURE_MAP.Sorcerer).toBeDefined();
		expect(SUBCLASS_FEATURE_MAP.Sorcerer?.["Draconic Bloodline"]).toBeDefined();
		expect(CLASS_STARTING_INFO.Sorcerer).toBeDefined();
		expect(CLASS_SUBCLASS_LEVEL.Sorcerer).toBe(1);
		expect(CLASS_SUBCLASS_LEVEL.Rogue).toBe(3);
	});
});
