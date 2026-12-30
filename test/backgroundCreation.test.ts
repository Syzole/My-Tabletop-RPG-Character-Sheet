import { describe, expect, it } from "vitest";
import { phbBackgrounds } from "@/private-assets/data/backgrounds/generated/phb.backgrounds";
import { BACKGROUND_OPTIONS, getBackgroundStartingEquipment } from "@/constants/backgrounds";
import { createCharacter, type CreateCharacterInput } from "@/utils/createCharacter";
import { getClassHitDie } from "@/utils/classRules";
import type { SkillName } from "@/types/skills";

function createAcolyteRogue(overrides: Partial<CreateCharacterInput> = {}) {
	return createCharacter({
		name: "Test",
		speciesName: "Human",
		classDisplayName: "Rogue",
		level: 1,
		backgroundKey: "acolyte",
		selectedSkills: [ "stealth", "acrobatics" ],
		...overrides,
	});
}

describe("background creation", () => {
	it("lists all generated PHB backgrounds plus Custom", () => {
		expect(BACKGROUND_OPTIONS).toHaveLength(Object.keys(phbBackgrounds).length + 1);
		expect(BACKGROUND_OPTIONS.some((option) => option.label === "Folk Hero")).toBe(true);
	});

	it("applies background skills, tools, equipment, and feature once", () => {
		const character = createAcolyteRogue();

		expect(character.skills.insight.proficient).toBe("proficient");
		expect(character.skills.religion.proficient).toBe("proficient");
		expect(character.equipment).toHaveProperty("Vestments");
		expect(character.backgroundFeatures?.["Shelter of the Faithful"]?.source).toBe("Background");
	});

	it("gives background features as independent clones", () => {
		const character = createAcolyteRogue();
		const feature = character.backgroundFeatures?.["Shelter of the Faithful"];
		expect(feature).toBeDefined();

		feature!.description = "changed";
		expect(phbBackgrounds.Acolyte.feat?.description).not.toBe("changed");
		expect(character.background?.feat?.description).not.toBe("changed");
	});

	it("keeps custom backgrounds empty except for the custom name", () => {
		const character = createAcolyteRogue({ backgroundKey: "custom", background: "My Past" });

		expect(character.background?.name).toBe("My Past");
		expect(character.background?.source).toBe("Custom");
		expect(character.backgroundFeatures).toEqual({});
		expect(getBackgroundStartingEquipment("custom")).toEqual({});
	});

	it("allows Rogue Expertise on a background-granted skill", () => {
		const character = createAcolyteRogue({
			level: 1,
			expertiseSelections: [ "insight" ],
		});

		expect(character.skills.insight.proficient).toBe("expertise");
		expect(character.features?.Expertise?.selection?.has("insight")).toBe(true);
	});
});

describe("getClassHitDie", () => {
	it("uses class hit dice with a d8 fallback", () => {
		expect(getClassHitDie("Rogue")).toBe(8);
		expect(getClassHitDie("Sorcerer")).toBe(6);
		expect(getClassHitDie("Wizard")).toBe(8);
		expect(getClassHitDie("Cleric")).toBe(8);
	});

	it("uses the class hit die for created characters", () => {
		const rogue = createAcolyteRogue();
		const sorcerer = createCharacter({
			name: "Test",
			speciesName: "Human",
			classDisplayName: "Sorcerer",
			level: 1,
		});

		expect(rogue.hitDice).toHaveProperty("d8");
		expect(sorcerer.hitDice).toHaveProperty("d6");
	});
});

describe("background creation application", () => {
	const baseInput = {
		name: "Test Character",
		playerName: "Player",
		speciesName: "Human",
		classDisplayName: "Rogue",
		subclass: undefined,
		level: 1,
		alignment: "Lawful Neutral",
		baseStats: { strength: 10, dexterity: 15, constitution: 14, intelligence: 10, wisdom: 10, charisma: 8 },
		selectedSkills: ["stealth", "perception"] as SkillName[],
		classEquipmentSelections: undefined,
		expertiseSelections: ["stealth"],
		dragonAncestor: undefined,
		selectedCantrips: undefined,
		selectedSpells: undefined,
	};

	it("returns the expected hit dice", () => {
		expect(getClassHitDie("Fighter")).toBe(10);
	});

	it("background skills are marked proficient when using PHB background key", () => {
		const char = createCharacter({
			...baseInput,
			backgroundKey: "acolyte",
		});
		expect(char.skills.perception.proficient).toBe("proficient");
		expect(char.skills.arcana.proficient).toBe("none");
	});

	it("background features and feat are copied into backgroundFeatures using PHB background key", () => {
		const char = createCharacter({
			...baseInput,
			backgroundKey: "acolyte",
		});
		expect(char.backgroundFeatures!["Shelter of the Faithful"]).toBeDefined();
	});

	it("Custom background has empty features when backgroundKey is custom", () => {
		const char = createCharacter({
			...baseInput,
			backgroundKey: "custom",
		});
		expect(Object.keys(char.backgroundFeatures!)).toEqual([]);
	});

	it("Sage background grants Arcana proficiency", () => {
		const char = createCharacter({
			...baseInput,
			backgroundKey: "sage",
		});
		expect(char.skills.arcana.proficient).toBe("proficient");
	});

	it("resolves every offered background option at creation", () => {
		for (const option of BACKGROUND_OPTIONS) {
			const char = createCharacter({
				...baseInput,
				backgroundKey: option.key,
			});
			expect(char.background.name).toBe(option.label);
		}
	});
});
