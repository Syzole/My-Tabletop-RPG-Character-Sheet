import { describe, expect, it } from "vitest";
import { DEV_USER_ID } from "@/types/characterRecord";
import type { Character } from "@/types/character";
import type { Species } from "@/types/species";
import { testSorcWar } from "@/private-assets/mocks/testSorcWar";
import { LocalCharacterRepository } from "@/storage/localCharacterRepository";
import { decodeTaggedJson, encodeTaggedJson } from "@/utils/characterCodec";
import { createCharacter } from "@/utils/createCharacter";
import { applyLevelUp } from "@/utils/levelUp";
import { takeLongRest, takeShortRest } from "@/utils/rest";
import { resolveSpecies } from "@/utils/species";
import { applySpeciesSpells, getSpeciesSpellGrants } from "@/utils/speciesSpells";
import { canConsumeFreeCast, canConsumeSlot, castSpell } from "@/utils/spell";
import { makeCharacter } from "./fixtures";

function drow(): Species {
	const species = resolveSpecies("Elf", { subspecies: "Drow" });
	if (!species) throw new Error("Drow Elf missing from species data");
	return species;
}

class FakeStorage implements Storage {
	private readonly data = new Map<string, string>();
	get length() {
		return this.data.size;
	}
	clear() {
		this.data.clear();
	}
	getItem(key: string) {
		return this.data.get(key) ?? null;
	}
	key(index: number) {
		return [...this.data.keys()][index] ?? null;
	}
	removeItem(key: string) {
		this.data.delete(key);
	}
	setItem(key: string, value: string) {
		this.data.set(key, value);
	}
}

describe("species spell grants", () => {
	it("merges Drow grants through resolveSpecies", () => {
		const grants = getSpeciesSpellGrants(drow());
		expect(grants.map((g) => [g.spell, g.level, g.kind])).toEqual([
			["dancing lights", 1, "cantrip"],
			["faerie fire", 3, "freeCast"],
			["darkness", 5, "freeCast"],
		]);
	});

	it("grants Drow spells at the right total levels", () => {
		const species = drow();
		const level1 = applySpeciesSpells(undefined, species, 1);
		expect(Object.keys(level1?.spells ?? {})).toEqual(["Dancing Lights"]);
		expect(level1?.spells["Dancing Lights"]).toMatchObject({
			source: "Race",
			ability: "charisma",
		});
		expect(level1?.spells["Dancing Lights"].freeCasts).toBeUndefined();

		const level3 = applySpeciesSpells(undefined, species, 3);
		expect(level3?.spells["Faerie Fire"]).toMatchObject({
			source: "Race",
			ability: "charisma",
			freeCasts: {
				max: 1,
				used: 0,
				reset: "longRest",
			},
		});
		// 2014 Drow Magic does not allow casting these with class spell slots.
		expect(
			level3?.spells["Faerie Fire"].freeCasts?.canUseSlotsAfterFreeCasts,
		).toBeUndefined();
		expect(level3?.spells.Darkness).toBeUndefined();

		const level5 = applySpeciesSpells(undefined, species, 5);
		expect(level5?.spells.Darkness.freeCasts).toMatchObject({
			max: 1,
			used: 0,
			reset: "longRest",
		});
	});

	it("re-applies idempotently and preserves spent free casts", () => {
		const species = drow();
		const level3 = applySpeciesSpells(undefined, species, 3)!;
		expect(applySpeciesSpells(level3, species, 3)).toBe(level3);

		const spent = {
			...level3,
			spells: {
				...level3.spells,
				"Faerie Fire": {
					...level3.spells["Faerie Fire"],
					freeCasts: { ...level3.spells["Faerie Fire"].freeCasts!, used: 1 },
				},
			},
		};
		expect(applySpeciesSpells(spent, species, 3)).toBe(spent);
		const level5 = applySpeciesSpells(spent, species, 5);
		expect(level5?.spells["Faerie Fire"].freeCasts?.used).toBe(1);
		expect(level5?.spells.Darkness.freeCasts?.used).toBe(0);
	});

	it("attaches a free cast to an existing class spell without losing slot casting", () => {
		const tiefling = resolveSpecies("Tiefling")!;
		const spellcasting = applySpeciesSpells(
			{
				spells: {
					"Hellish Rebuke": {
						spell: { name: "Hellish Rebuke" } as never,
						source: "Warlock",
						ability: "charisma",
					},
				},
				leveledSlots: { 1: { used: 0, max: 1 } },
			},
			tiefling,
			5,
		)!;
		const entry = spellcasting.spells["Hellish Rebuke"];
		expect(entry.source).toBe("Warlock");
		expect(entry.freeCasts).toMatchObject({
			max: 1,
			reset: "longRest",
			canUseSlotsAfterFreeCasts: true,
		});
		expect(canConsumeFreeCast(entry)).toBe(true);
		expect(canConsumeSlot(spellcasting, 1, entry)).toBe(true);
		expect(spellcasting.spells.Thaumaturgy.source).toBe("Race");
		expect(spellcasting.spells.Darkness.source).toBe("Race");
	});

	it("allows slot casting after free casts only when the grant says so", () => {
		const species = {
			name: "Test",
			features: {},
			spellGrants: [
				{
					spell: "faerie fire",
					ability: "charisma",
					level: 1,
					kind: "freeCast",
					max: 1,
					reset: "longRest",
					canUseSlotsAfterFreeCasts: true,
				},
			],
		} as unknown as Species;
		const spellcasting = applySpeciesSpells(undefined, species, 1)!;
		expect(
			spellcasting.spells["Faerie Fire"].freeCasts?.canUseSlotsAfterFreeCasts,
		).toBe(true);
	});

	it("supports at-will grants without consuming a cast", () => {
		const species = {
			name: "Test",
			features: {},
			spellGrants: [
				{ spell: "detect magic", ability: "intelligence", level: 1, kind: "atWill" },
			],
		} as unknown as Species;
		const spellcasting = applySpeciesSpells(undefined, species, 1)!;
		const entry = spellcasting.spells["Detect Magic"];
		expect(entry.freeCasts).toEqual({
			max: 1,
			used: 0,
			reset: "other",
			atWill: true,
		});
		expect(canConsumeFreeCast(entry)).toBe(true);
		const character = makeCharacter({ level: 1, race: species, spellcasting });
		expect(castSpell(character, "free", "Detect Magic", 1)).toBe(character);
	});

	it("casts Drow free spells and resets them on a long rest", () => {
		const species = drow();
		const character = makeCharacter({
			level: 3,
			race: species,
			spellcasting: applySpeciesSpells(undefined, species, 3),
		});
		const cast = castSpell(character, "free", "Faerie Fire", 1)!;
		expect(cast.spellcasting?.spells["Faerie Fire"].freeCasts?.used).toBe(1);
		expect(
			canConsumeFreeCast(cast.spellcasting!.spells["Faerie Fire"]),
		).toBe(false);

		const shortRest = takeShortRest(cast);
		expect(shortRest.spellcasting?.spells["Faerie Fire"].freeCasts?.used).toBe(1);
		const longRest = takeLongRest(cast);
		expect(longRest.spellcasting?.spells["Faerie Fire"].freeCasts?.used).toBe(0);
	});

	it("gives the sorlock mock its Drow spells", () => {
		const spells = testSorcWar.spellcasting?.spells ?? {};
		expect(spells["Dancing Lights"]).toMatchObject({ source: "Race" });
		expect(spells["Faerie Fire"]).toMatchObject({
			source: "Race",
			freeCasts: { max: 1, used: 0, reset: "longRest" },
		});
		expect(spells.Darkness).toBeUndefined();
		expect(spells["Eldritch Blast"]).toBeDefined();
	});

	it("creates a Drow character with subspecies and race spells", () => {
		const level1 = createCharacter({
			name: "Drow",
			speciesName: "Elf",
			subspecies: "Drow",
			classDisplayName: "Sorcerer",
			selectedCantrips: ["Fire Bolt", "Mage Hand", "Prestidigitation", "Ray of Frost"],
			selectedSpells: ["Burning Hands", "Shield"],
		});
		expect(level1.race.name).toBe("Drow Elf");
		expect(level1.spellcasting?.spells["Dancing Lights"].source).toBe("Race");
		expect(level1.spellcasting?.spells["Faerie Fire"]).toBeUndefined();

		const level3 = createCharacter({
			name: "Drow 3",
			speciesName: "Elf",
			subspecies: "Drow",
			classDisplayName: "Sorcerer",
			level: 3,
			selectedCantrips: ["Fire Bolt", "Mage Hand", "Prestidigitation", "Ray of Frost"],
			selectedSpells: ["Burning Hands", "Shield"],
		});
		expect(level3.spellcasting?.spells["Faerie Fire"].freeCasts?.max).toBe(1);
	});

	it("adds newly unlocked race spells on level up", () => {
		const species = drow();
		const character = makeCharacter({
			level: 4,
			classes: [{ class: "Sorcerer", subclass: "Draconic Bloodline", level: 4 }],
			race: species,
			hitPoints: { current: 20, max: 20, temporary: 0 },
			hitDice: { d8: { total: 4, used: 0 } },
			spellcasting: applySpeciesSpells(undefined, species, 4),
		});
		const next = applyLevelUp(character, { hp: { mode: "average" } });
		expect(next.level).toBe(5);
		expect(next.spellcasting?.spells.Darkness).toMatchObject({
			source: "Race",
			freeCasts: { max: 1, used: 0, reset: "longRest" },
		});
	});

	it("backfills race spells for saved characters missing the data", async () => {
		const storage = new FakeStorage();
		const repo = new LocalCharacterRepository(storage, {
			storageKey: "test:characters",
		});
		const character = createCharacter({
			name: "Old Drow",
			speciesName: "Elf",
			subspecies: "Drow",
			classDisplayName: "Sorcerer",
			level: 3,
			selectedCantrips: ["Fire Bolt", "Mage Hand", "Prestidigitation", "Ray of Frost"],
			selectedSpells: ["Burning Hands", "Shield"],
		});
		const created = await repo.create(DEV_USER_ID, character);

		const records = decodeTaggedJson(
			storage.getItem("test:characters")!,
		) as Record<string, { id: string; character: Character }>;
		const saved = records[created.id];
		delete saved.character.race.spellGrants;
		delete saved.character.spellcasting;
		storage.setItem("test:characters", encodeTaggedJson(records));

		const loaded = await repo.get(DEV_USER_ID, created.id);
		expect(loaded?.character.spellcasting?.spells["Dancing Lights"].source).toBe(
			"Race",
		);
		expect(loaded?.character.spellcasting?.spells["Faerie Fire"].freeCasts?.max).toBe(1);
	});
});
