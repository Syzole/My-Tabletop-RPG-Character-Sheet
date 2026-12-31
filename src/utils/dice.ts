export type Rng = () => number;

export type RollMode = "normal" | "advantage" | "disadvantage";

export interface RollResult {
	kind: "d20" | "damage" | "feature";
	label: string;
	dice: number[];
	modifier: number;
	total: number;
	natural?: number;
	flags: string[];
}

function assertSides(sides: number): void {
	if (!Number.isInteger(sides) || sides < 1) {
		throw new RangeError(`sides must be an integer >= 1, got ${sides}`);
	}
}

export function rollDie(sides: number, rng: Rng = Math.random): number {
	assertSides(sides);
	const value = rng();
	if (!Number.isFinite(value) || value < 0 || value >= 1) {
		throw new RangeError(`rng must return a number in [0, 1), got ${value}`);
	}
	return Math.floor(value * sides) + 1;
}

export function rollDice(count: number, sides: number, rng: Rng = Math.random): number[] {
	if (!Number.isInteger(count) || count < 0) {
		throw new RangeError(`count must be an integer >= 0, got ${count}`);
	}
	assertSides(sides);
	const dice: number[] = [];
	for (let i = 0; i < count; i++) {
		dice.push(rollDie(sides, rng));
	}
	return dice;
}
