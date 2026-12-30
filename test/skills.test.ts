import { describe, expect, it } from "vitest";
import { makeCharacter } from "./fixtures";
import { defaultSkills } from "@/types/skills";
import { calculateSkillModifier } from "@/utils/skills";
import { camelCaseToTitleCase } from "@/utils/text";

function characterWith(
	proficient: "none" | "proficient" | "expertise" | "halfProficient",
	level = 5,
) {
	return makeCharacter({
		level,
		baseStats: {
			strength: 10,
			dexterity: 16,
			constitution: 10,
			intelligence: 10,
			wisdom: 10,
			charisma: 10,
		},
		skills: {
			...defaultSkills,
			stealth: { stat: "dexterity", proficient },
		},
	});
}

describe("calculateSkillModifier", () => {
	it("adds the stat modifier with no proficiency", () => {
		expect(calculateSkillModifier(characterWith("none"), "stealth")).toBe(3);
	});

	it("adds proficiency bonus for proficient skills", () => {
		expect(calculateSkillModifier(characterWith("proficient"), "stealth")).toBe(6);
	});

	it("doubles proficiency for expertise", () => {
		expect(calculateSkillModifier(characterWith("expertise"), "stealth")).toBe(9);
	});

	it("halves proficiency bonus for half proficiency", () => {
		expect(calculateSkillModifier(characterWith("halfProficient"), "stealth")).toBe(4);
	});
});

describe("camelCaseToTitleCase", () => {
	it("splits camelCase and acronyms into title case", () => {
		expect(camelCaseToTitleCase("animalHandling")).toBe("Animal Handling");
		expect(camelCaseToTitleCase("sleightOfHand")).toBe("Sleight Of Hand");
	});
});
