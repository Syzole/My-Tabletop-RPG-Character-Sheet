import { afterEach, describe, expect, it } from "vitest";
import useCharacterStore from "@/stores/CharacterStore";
import { makeCharacter } from "./fixtures";

afterEach(() => {
	useCharacterStore.setState({ character: null });
});

describe("CharacterStore.levelUpCharacter", () => {
	it("returns no unlocks when there is no character", () => {
		useCharacterStore.setState({ character: null });
		expect(useCharacterStore.getState().levelUpCharacter()).toEqual([]);
	});

	it("levels only the primary class and sets total level to the class sum", () => {
		const character = makeCharacter({
			level: 3,
			classes: [
				{ class: "Rogue", level: 1 },
				{ class: "Fighter", level: 2 },
			],
			features: {},
		});
		useCharacterStore.setState({ character });

		const unlocked = useCharacterStore.getState().levelUpCharacter();
		const next = useCharacterStore.getState().character!;

		expect(next.classes).toEqual([
			{ class: "Rogue", level: 2 },
			{ class: "Fighter", level: 2 },
		]);
		expect(next.level).toBe(4);
		expect(unlocked).toContain("Cunning Action");
		expect(next.features?.["Cunning Action"]).toBeDefined();
	});
});
