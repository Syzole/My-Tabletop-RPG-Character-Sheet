import { describe, expect, it } from "vitest";
import { phbBackgrounds } from "@/private-assets/data/backgrounds/generated/phb.backgrounds";
import { BACKGROUND_OPTIONS, getBackgroundStartingEquipment } from "@/constants/backgrounds";
import { createCharacter, type CreateCharacterInput } from "@/utils/createCharacter";
import { getClassHitDie } from "@/utils/classRules";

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
