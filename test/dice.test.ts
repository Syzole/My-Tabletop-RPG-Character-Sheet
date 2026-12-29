import { describe, expect, it, vi } from "vitest";
import { rollDice, rollDie } from "@/utils/dice";

function sequenceRng(...values: number[]) {
	let index = 0;
	return () => {
		if (index >= values.length) throw new Error("RNG exhausted");
		return values[index++];
	};
}

describe("rollDie", () => {
	it("maps rng boundaries to 1..sides", () => {
		expect(rollDie(6, () => 0)).toBe(1);
		expect(rollDie(6, () => 0.999999)).toBe(6);
		expect(rollDie(20, () => 0.5)).toBe(11);
		expect(rollDie(1, () => 0.5)).toBe(1);
	});

	it("defaults to Math.random", () => {
		const spy = vi.spyOn(Math, "random").mockReturnValue(0.5);
		expect(rollDie(20)).toBe(11);
		expect(spy).toHaveBeenCalledTimes(1);
		spy.mockRestore();
	});

	it("validates sides and rng output", () => {
		expect(() => rollDie(0, () => 0)).toThrow();
		expect(() => rollDie(-4, () => 0)).toThrow();
		expect(() => rollDie(6.5, () => 0)).toThrow();
		expect(() => rollDie(6, () => -0.01)).toThrow();
		expect(() => rollDie(6, () => 1)).toThrow();
		expect(() => rollDie(6, () => Number.NaN)).toThrow();
	});
});

describe("rollDice", () => {
	it("rolls count dice in order using the rng sequence", () => {
		const rng = sequenceRng(0, 0.5, 0.999999);
		expect(rollDice(3, 6, rng)).toEqual([1, 4, 6]);
		expect(rollDice(0, 6, () => 0)).toEqual([]);
	});

	it("validates count and sides", () => {
		expect(() => rollDice(-1, 6, () => 0)).toThrow();
		expect(() => rollDice(1.5, 6, () => 0)).toThrow();
		expect(() => rollDice(2, 0, () => 0)).toThrow();
		expect(() => rollDice(2, 5.5, () => 0)).toThrow();
		expect(() => rollDice(0, 0, () => 0)).toThrow();
	});
});
