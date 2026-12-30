import { describe, expect, it } from "vitest";
import type { Character } from "@/types/character";
import type { Feature } from "@/types/feature";
import type { Armor, Item } from "@/types/item";
import type { Spell } from "@/types/spell";
import { SpellLevel } from "@/types/spell";
import { statName } from "@/types/stats";
import { applyCharacterCommand } from "@/utils/characterCommands";
import { takeLongRest, takeShortRest } from "@/utils/rest";
import { makeCharacter, makeFeature } from "./fixtures";

const shield = { name: "Shield", level: SpellLevel.First } as Spell;

function restCharacter(overrides: Partial<Character> = {}): Character {
	return makeCharacter({
		level: 5,
		hitPoints: { current: 10, max: 40, temporary: 7 },
		deathSaves: { successes: 2, failures: 1, isStabilized: true },
		hitDice: { d8: { total: 5, used: 2 } },
		features: {
			"Second Wind": makeFeature("Second Wind", {
				source: "Fighter",
				recharge: "Short",
				charges: 1,
				chargesUsed: 1,
				usedThisTurn: true,
			}),
			"Action Surge": makeFeature("Action Surge", {
				source: "Fighter",
				recharge: "Short",
				charges: 1,
				chargesUsed: 1,
			}),
			"Expertise (Level 6)": makeFeature("Expertise", {
				source: "Rogue",
				recharge: "Long",
				charges: 1,
				chargesUsed: 1,
				usedThisTurn: true,
			}),
			"Other Charge": makeFeature("Other Charge", {
				recharge: "Other",
				charges: 1,
				chargesUsed: 1,
				usedThisTurn: true,
			}),
			"Uncharged": makeFeature("Uncharged", {
				recharge: "Short",
				usedThisTurn: true,
			}),
			"Sneak Attack": makeFeature("Sneak Attack", {
				usedThisTurn: true,
			}),
			"Passive": makeFeature("Passive"),
		},
		race: {
			features: {
				"Fey Step": makeFeature("Fey Step", {
					source: "Race",
					recharge: "Dawn",
					charges: 1,
					chargesUsed: 1,
				}),
			},
		} as unknown as Character["race"],
		backgroundFeatures: {
			"Background Feature": makeFeature("Background Feature", {
				source: "Background",
				recharge: "Long",
				charges: 2,
				chargesUsed: 1,
			}),
		},
		feats: {
			Lucky: makeFeature("Lucky", {
				source: "Feat",
				recharge: "Short",
				charges: 3,
				chargesUsed: 2,
				usedThisTurn: true,
			}),
			"Ability Score Improvement (Level 8)": makeFeature(
				"Ability Score Improvement",
				{
					source: "Feat",
					recharge: "Long",
					charges: 1,
					chargesUsed: 1,
					usedThisTurn: true,
				},
			),
		},
		equipment: {
			Ring: {
				name: "Ring of Luck",
				rarity: "Rare",
				grantsFeatures: {
					"Ring Luck": makeFeature("Ring Luck", {
						recharge: "Short",
						charges: 1,
						chargesUsed: 1,
					}),
				},
			} as Item,
		},
		armor: {
			name: "Helm",
			rarity: "Uncommon",
			armorClass: 12,
			type: "light",
			grantsFeatures: {
				"Helm Sight": makeFeature("Helm Sight", {
					recharge: "Long",
					charges: 1,
					chargesUsed: 1,
				}),
			},
		} as unknown as Armor,
		spellcasting: {
			spells: {
				Short: {
					spell: shield,
					source: "Feat",
					ability: statName.Charisma,
					freeCasts: { max: 1, used: 1, reset: "shortRest" },
				},
				Long: {
					spell: shield,
					source: "Feat",
					ability: statName.Charisma,
					freeCasts: { max: 1, used: 1, reset: "longRest" },
				},
				Dawn: {
					spell: shield,
					source: "Feat",
					ability: statName.Charisma,
					freeCasts: { max: 1, used: 1, reset: "dawn" },
				},
				Other: {
					spell: shield,
					source: "Feat",
					ability: statName.Charisma,
					freeCasts: { max: 1, used: 1, reset: "other" },
				},
			},
			leveledSlots: { 1: { used: 1, max: 2 }, 3: { used: 2, max: 2 } },
			pactSlots: { slotLevel: 2, max: 2, used: 1 },
		},
		...overrides,
	} as Partial<Character>);
}

function feature(
	character: Character,
	map: "features" | "backgroundFeatures" | "feats" | "race",
	key: string,
): Feature {
	if (map === "race") return character.race.features![key];
	if (map === "backgroundFeatures") return character.backgroundFeatures![key];
	if (map === "feats") return character.feats![key];
	return character.features![key];
}

describe("takeShortRest", () => {
	it("resets only short-rest charges and spell resources, clears usedThisTurn, and preserves the rest", () => {
		const original = restCharacter();
		const snapshot = structuredClone(original);
		const next = takeShortRest(original);

		expect(next).not.toBe(original);
		expect(original).toEqual(snapshot);

		// Short-rest feature charges are refreshed across all owned sources.
		expect(feature(next, "features", "Second Wind").chargesUsed).toBe(0);
		expect(feature(next, "features", "Action Surge").chargesUsed).toBe(0);
		expect(feature(next, "feats", "Lucky").chargesUsed).toBe(0);
		expect(
			next.equipment.Ring.grantsFeatures?.["Ring Luck"].chargesUsed,
		).toBe(0);

		// Long / dawn / other charges and charge-less features are untouched.
		expect(feature(next, "features", "Expertise (Level 6)").chargesUsed).toBe(1);
		expect(feature(next, "features", "Other Charge").chargesUsed).toBe(1);
		expect(feature(next, "race", "Fey Step").chargesUsed).toBe(1);
		expect(feature(next, "backgroundFeatures", "Background Feature").chargesUsed).toBe(1);
		expect(feature(next, "feats", "Ability Score Improvement (Level 8)").chargesUsed).toBe(1);
		expect(next.armor?.grantsFeatures?.["Helm Sight"].chargesUsed).toBe(1);
		expect(feature(next, "features", "Uncharged").chargesUsed).toBeUndefined();

		// usedThisTurn is cleared everywhere.
		expect(feature(next, "features", "Second Wind").usedThisTurn).toBe(false);
		expect(feature(next, "features", "Expertise (Level 6)").usedThisTurn).toBe(false);
		expect(feature(next, "features", "Other Charge").usedThisTurn).toBe(false);
		expect(feature(next, "features", "Uncharged").usedThisTurn).toBe(false);
		expect(feature(next, "features", "Sneak Attack").usedThisTurn).toBe(false);
		expect(feature(next, "feats", "Lucky").usedThisTurn).toBe(false);
		expect(feature(next, "feats", "Ability Score Improvement (Level 8)").usedThisTurn).toBe(false);

		// Short-rest spell resources refresh; leveled slots and others do not.
		expect(next.spellcasting?.pactSlots?.used).toBe(0);
		expect(next.spellcasting?.spells.Short.freeCasts?.used).toBe(0);
		expect(next.spellcasting?.spells.Long.freeCasts?.used).toBe(1);
		expect(next.spellcasting?.spells.Dawn.freeCasts?.used).toBe(1);
		expect(next.spellcasting?.spells.Other.freeCasts?.used).toBe(1);
		expect(next.spellcasting?.leveledSlots?.[1].used).toBe(1);
		expect(next.spellcasting?.leveledSlots?.[3].used).toBe(2);

		// Physical state is untouched on a short rest.
		expect(next.hitPoints).toEqual({ current: 10, max: 40, temporary: 7 });
		expect(next.hitDice).toEqual({ d8: { total: 5, used: 2 } });
		expect(next.deathSaves).toEqual({
			successes: 2,
			failures: 1,
			isStabilized: true,
		});
	});

	it("does not mutate feature maps or entries of the original", () => {
		const original = restCharacter();
		const originalFeatures = original.features;
		const originalFeats = original.feats;
		const originalEquipment = original.equipment;
		const originalRing = original.equipment.Ring;

		expect(takeShortRest(original)).toEqual(takeShortRest(original));
		expect(original.features).toBe(originalFeatures);
		expect(original.feats).toBe(originalFeats);
		expect(original.equipment).toBe(originalEquipment);
		expect(original.equipment.Ring).toBe(originalRing);
	});
});

describe("takeLongRest", () => {
	it("restores HP, temp HP, death saves, hit dice, long-rest features, and spell resources", () => {
		const original = restCharacter();
		const snapshot = structuredClone(original);
		const next = takeLongRest(original);

		expect(next).not.toBe(original);
		expect(original).toEqual(snapshot);

		expect(next.hitPoints).toEqual({ current: 40, max: 40, temporary: 0 });
		expect(next.deathSaves).toEqual({
			successes: 0,
			failures: 0,
			isStabilized: false,
		});
		// Level 5, total 5 -> floor(5/2) = 2 recovered; used 2 -> 0.
		expect(next.hitDice).toEqual({ d8: { total: 5, used: 0 } });

		// Short / long / dawn charges reset; "other" and charge-less are untouched.
		expect(feature(next, "features", "Second Wind").chargesUsed).toBe(0);
		expect(feature(next, "features", "Action Surge").chargesUsed).toBe(0);
		expect(feature(next, "features", "Expertise (Level 6)").chargesUsed).toBe(0);
		expect(feature(next, "features", "Other Charge").chargesUsed).toBe(1);
		expect(feature(next, "features", "Uncharged").chargesUsed).toBeUndefined();
		expect(feature(next, "race", "Fey Step").chargesUsed).toBe(0);
		expect(feature(next, "backgroundFeatures", "Background Feature").chargesUsed).toBe(0);
		expect(feature(next, "feats", "Lucky").chargesUsed).toBe(0);
		expect(feature(next, "feats", "Ability Score Improvement (Level 8)").chargesUsed).toBe(0);
		expect(next.equipment.Ring.grantsFeatures?.["Ring Luck"].chargesUsed).toBe(0);
		expect(next.armor?.grantsFeatures?.["Helm Sight"].chargesUsed).toBe(0);

		// usedThisTurn is cleared everywhere.
		for (const key of [
			"Second Wind",
			"Expertise (Level 6)",
			"Other Charge",
			"Uncharged",
			"Sneak Attack",
		]) {
			expect(feature(next, "features", key).usedThisTurn).toBe(false);
		}
		expect(feature(next, "feats", "Lucky").usedThisTurn).toBe(false);
		expect(feature(next, "feats", "Ability Score Improvement (Level 8)").usedThisTurn).toBe(false);

		// All free casts except "other", all leveled slots, and pact slots reset.
		expect(next.spellcasting?.spells.Short.freeCasts?.used).toBe(0);
		expect(next.spellcasting?.spells.Long.freeCasts?.used).toBe(0);
		expect(next.spellcasting?.spells.Dawn.freeCasts?.used).toBe(0);
		expect(next.spellcasting?.spells.Other.freeCasts?.used).toBe(1);
		expect(next.spellcasting?.leveledSlots).toEqual({
			1: { used: 0, max: 2 },
			3: { used: 0, max: 2 },
		});
		expect(next.spellcasting?.pactSlots?.used).toBe(0);
	});

	it.each([
		{ total: 5, used: 4, expectedUsed: 2 },
		{ total: 2, used: 2, expectedUsed: 1 },
		{ total: 1, used: 1, expectedUsed: 0 },
		{ total: 5, used: 0, expectedUsed: 0 },
	])(
		"recovers floor(total/2) minimum 1 hit dice for total $total used $used",
		({ total, used, expectedUsed }) => {
			const original = restCharacter({
				hitDice: { d8: { total, used } },
			});
			expect(takeLongRest(original).hitDice?.d8).toEqual({
				total,
				used: expectedUsed,
			});
			expect(original.hitDice).toEqual({ d8: { total, used } });
		},
	);

	it("recovers each hit-die entry independently", () => {
		const original = restCharacter({
			hitDice: {
				d8: { total: 5, used: 4 },
				d6: { total: 1, used: 1 },
			},
		});

		expect(takeLongRest(original).hitDice).toEqual({
			d8: { total: 5, used: 2 },
			d6: { total: 1, used: 0 },
		});
	});
});

describe("rest commands", () => {
	it("dispatches shortRest and longRest without mutating the input", () => {
		const original = restCharacter();
		const snapshot = structuredClone(original);

		const short = applyCharacterCommand(original, { type: "shortRest" });
		expect(short.spellcasting?.pactSlots?.used).toBe(0);
		expect(feature(short, "features", "Second Wind").chargesUsed).toBe(0);
		expect(feature(short, "features", "Expertise (Level 6)").chargesUsed).toBe(1);
		expect(short.hitPoints).toEqual({ current: 10, max: 40, temporary: 7 });
		expect(original).toEqual(snapshot);

		const long = applyCharacterCommand(original, { type: "longRest" });
		expect(long.hitPoints).toEqual({ current: 40, max: 40, temporary: 0 });
		expect(long.hitDice?.d8.used).toBe(0);
		expect(feature(long, "features", "Expertise (Level 6)").chargesUsed).toBe(0);
		expect(original).toEqual(snapshot);
	});
});
