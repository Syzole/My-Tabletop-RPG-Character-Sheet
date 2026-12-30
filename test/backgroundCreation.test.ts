import { describe, it, expect, beforeEach } from "vitest";
import { createCharacter } from "../src/utils/createCharacter";
import { getClassHitDie } from "../src/utils/classRules";
import type { Character } from "../src/types/character";
import { SkillName } from "../src/types/skills";
import { BACKGROUND_OPTIONS } from "@/constants/backgrounds";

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

	beforeEach(() => {
		// Reset any global state
	});

	it("getClassHitDie returns correct values", () => {
		expect(getClassHitDie("Rogue")).toBe(8);
		expect(getClassHitDie("Sorcerer")).toBe(6);
		expect(getClassHitDie("Fighter")).toBe(10);
		expect(getClassHitDie("Wizard")).toBe(8); // fallback
		expect(getClassHitDie("Cleric")).toBe(8); // fallback
	});

	it("background skills are marked proficient when using PHB background key", () => {
		const char = createCharacter({
			...baseInput,
			backgroundKey: "acolyte",
		});
		// Acolyte grants skill proficiencies
		expect(char.skills.perception.proficient).toBe("proficient");
		// Other skills not in Acolyte should remain "none"
		expect(char.skills.arcana.proficient).toBe("none");
	});

	it("background features and feat are copied into backgroundFeatures using PHB background key", () => {
		const char = createCharacter({
			...baseInput,
			backgroundKey: "acolyte",
		});
		// Acolyte has "Shelter of the Faithful" feature
		expect(char.backgroundFeatures!["Shelter of the Faithful"]).toBeDefined();
	});

	it("Custom background has empty features when backgroundKey is custom", () => {
		const char = createCharacter({
			...baseInput,
			backgroundKey: "custom",
		});
		// backgroundFeatures is always initialized by createCharacter
		expect(Object.keys(char.backgroundFeatures!)).toEqual([]);
	});

	it("Sage background grants Arcana proficiency", () => {
		const char = createCharacter({
			...baseInput,
			backgroundKey: "sage",
		});
		// Sage grants Arcana proficiency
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