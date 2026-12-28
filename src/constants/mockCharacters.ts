import type { Character } from "@/types/character";
import { testCleric } from "@/private-assets/mocks/testCleric";
import { testFighter } from "@/private-assets/mocks/testFighter";
import { testRogue } from "@/private-assets/mocks/testRogue";
import { testSorc } from "@/private-assets/mocks/testSorc";
import { testSorcWar } from "@/private-assets/mocks/testSorcWar";
import { testWarlock } from "@/private-assets/mocks/testWarlock";
import { testWizard } from "@/private-assets/mocks/testWizard";

export type MockCharacterEntry = {
	slug: string;
	name: string;
	summary: string;
	character: Character;
};

export const MOCK_CHARACTER_LIST: MockCharacterEntry[] = [
	{
		slug: "rogue-assassin",
		name: "Corivar",
		summary: "High Elf Rogue 3 (Assassin)",
		character: testRogue,
	},
	{
		slug: "sorcerer-draconic",
		name: "Corivar",
		summary: "High Elf Sorcerer 1 (Draconic Bloodline)",
		character: testSorc,
	},
	{
		slug: "sorcerer-warlock",
		name: "Nephemis",
		summary: "Drow Elf Sorcerer 3 / Warlock 1 (Draconic / Fiend)",
		character: testSorcWar,
	},
	{
		slug: "fighter-champion",
		name: "Bram Ironhand",
		summary: "Human Fighter 5 (Champion)",
		character: testFighter,
	},
	{
		slug: "wizard-evoker",
		name: "Elowen Starweave",
		summary: "High Elf Wizard 5 (Evoker)",
		character: testWizard,
	},
	{
		slug: "cleric-life",
		name: "Mirelle Dawnbringer",
		summary: "Hill Dwarf Cleric 5 (Life Domain)",
		character: testCleric,
	},
	{
		slug: "warlock-fiend",
		name: "Vex Shadowborn",
		summary: "Tiefling Warlock 5 (The Fiend)",
		character: testWarlock,
	},
];

export const MOCK_CHARACTERS: Record<string, MockCharacterEntry> = Object.fromEntries(
	MOCK_CHARACTER_LIST.map((entry) => [entry.slug, entry]),
);
