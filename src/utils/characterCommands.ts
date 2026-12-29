import { ALIGNMENTS } from "@/constants/alignments";
import type { Character } from "@/types/character";
import type {
	CharacterCommand,
	CurrencyKey,
	TextFieldKey,
} from "@/types/commands";

export class CharacterCommandError extends Error {
	code: string;

	constructor(code: string, message: string) {
		super(message);
		this.name = "CharacterCommandError";
		this.code = code;
	}
}

const TEXT_FIELDS: readonly TextFieldKey[] = [
	"personalityTraits",
	"ideals",
	"bonds",
	"flaws",
];

const CURRENCY_KEYS: readonly CurrencyKey[] = [
	"copper",
	"silver",
	"gold",
	"platinum",
	"electrum",
];

function assertInteger(
	value: unknown,
	min: number,
	code: string,
	label: string,
): asserts value is number {
	if (typeof value !== "number" || !Number.isInteger(value) || value < min) {
		throw new CharacterCommandError(
			code,
			`${label} must be an integer >= ${min}`,
		);
	}
}

export function applyCharacterCommand(
	character: Character,
	command: CharacterCommand,
): Character {
	switch (command.type) {
		case "setNotes": {
			if (typeof command.notes !== "string") {
				throw new CharacterCommandError(
					"INVALID_NOTES",
					"Notes must be a string",
				);
			}
			return { ...character, notes: command.notes };
		}

		case "setProfile": {
			const next = { ...character };
			if (command.name !== undefined) {
				if (typeof command.name !== "string") {
					throw new CharacterCommandError(
						"INVALID_PROFILE",
						"Name must be a string",
					);
				}
				next.name = command.name;
			}
			if (command.playerName !== undefined) {
				if (typeof command.playerName !== "string") {
					throw new CharacterCommandError(
						"INVALID_PROFILE",
						"Player name must be a string",
					);
				}
				next.playerName = command.playerName;
			}
			if (command.alignment !== undefined) {
				if (
					typeof command.alignment !== "string" ||
					!(ALIGNMENTS as readonly string[]).includes(command.alignment)
				) {
					throw new CharacterCommandError(
						"INVALID_ALIGNMENT",
						`Unknown alignment: ${String(command.alignment)}`,
					);
				}
				next.alignment = command.alignment;
			}
			if (command.experiencePoints !== undefined) {
				assertInteger(
					command.experiencePoints,
					0,
					"INVALID_EXPERIENCE_POINTS",
					"Experience points",
				);
				next.experiencePoints = command.experiencePoints;
			}
			return next;
		}

		case "setHitPoints": {
			if (command.current !== undefined) {
				assertInteger(
					command.current,
					0,
					"INVALID_HIT_POINTS",
					"Current hit points",
				);
			}
			if (command.max !== undefined) {
				assertInteger(
					command.max,
					1,
					"INVALID_HIT_POINTS",
					"Max hit points",
				);
			}
			if (command.temporary !== undefined) {
				assertInteger(
					command.temporary,
					0,
					"INVALID_HIT_POINTS",
					"Temporary hit points",
				);
			}
			const max = command.max ?? character.hitPoints.max;
			const current = Math.min(
				command.current ?? character.hitPoints.current,
				max,
			);
			const temporary = command.temporary ?? character.hitPoints.temporary;
			return {
				...character,
				hitPoints: { current, max, temporary },
			};
		}

		case "damage": {
			assertInteger(command.amount, 0, "INVALID_AMOUNT", "Damage amount");
			const { current, max, temporary } = character.hitPoints;
			const absorbedByTemp = Math.min(temporary, command.amount);
			const remaining = command.amount - absorbedByTemp;
			return {
				...character,
				hitPoints: {
					current: Math.max(0, current - remaining),
					max,
					temporary: temporary - absorbedByTemp,
				},
			};
		}

		case "heal": {
			assertInteger(command.amount, 0, "INVALID_AMOUNT", "Heal amount");
			const { current, max, temporary } = character.hitPoints;
			return {
				...character,
				hitPoints: {
					current: Math.min(max, current + command.amount),
					max,
					temporary,
				},
			};
		}

		case "setHitDice": {
			if (typeof command.diceType !== "string" || command.diceType === "") {
				throw new CharacterCommandError(
					"INVALID_HIT_DICE",
					"Hit dice type must be a non-empty string",
				);
			}
			if (command.total !== undefined) {
				assertInteger(
					command.total,
					0,
					"INVALID_HIT_DICE",
					"Hit dice total",
				);
			}
			if (command.used !== undefined) {
				assertInteger(command.used, 0, "INVALID_HIT_DICE", "Hit dice used");
			}
			const existing = character.hitDice?.[command.diceType] ?? {
				total: 0,
				used: 0,
			};
			const total = command.total ?? existing.total;
			const used = Math.min(command.used ?? existing.used, total);
			return {
				...character,
				hitDice: {
					...character.hitDice,
					[command.diceType]: { total, used },
				},
			};
		}

		case "setDeathSaves": {
			if (command.successes !== undefined) {
				assertInteger(
					command.successes,
					0,
					"INVALID_DEATH_SAVES",
					"Death save successes",
				);
				if (command.successes > 3) {
					throw new CharacterCommandError(
						"INVALID_DEATH_SAVES",
						"Death save successes must be at most 3",
					);
				}
			}
			if (command.failures !== undefined) {
				assertInteger(
					command.failures,
					0,
					"INVALID_DEATH_SAVES",
					"Death save failures",
				);
				if (command.failures > 3) {
					throw new CharacterCommandError(
						"INVALID_DEATH_SAVES",
						"Death save failures must be at most 3",
					);
				}
			}
			if (
				command.isStabilized !== undefined &&
				typeof command.isStabilized !== "boolean"
			) {
				throw new CharacterCommandError(
					"INVALID_DEATH_SAVES",
					"Stabilized must be a boolean",
				);
			}
			return {
				...character,
				deathSaves: {
					successes: command.successes ?? character.deathSaves.successes,
					failures: command.failures ?? character.deathSaves.failures,
					isStabilized:
						command.isStabilized ?? character.deathSaves.isStabilized,
				},
			};
		}

		case "setCurrency": {
			if (
				typeof command.currency !== "object" ||
				command.currency === null ||
				Array.isArray(command.currency)
			) {
				throw new CharacterCommandError(
					"INVALID_CURRENCY",
					"Currency must be an object",
				);
			}
			const updates: Partial<Record<CurrencyKey, number>> = {};
			for (const [key, value] of Object.entries(command.currency)) {
				if (!CURRENCY_KEYS.includes(key as CurrencyKey)) {
					throw new CharacterCommandError(
						"INVALID_CURRENCY",
						`Unknown currency: ${key}`,
					);
				}
				if (value === undefined) continue;
				assertInteger(value, 0, "INVALID_CURRENCY", `Currency ${key}`);
				updates[key as CurrencyKey] = value;
			}
			return {
				...character,
				currency: { ...character.currency, ...updates },
			};
		}

		case "setTextField": {
			if (!TEXT_FIELDS.includes(command.field)) {
				throw new CharacterCommandError(
					"INVALID_TEXT_FIELD",
					`Unknown text field: ${String(command.field)}`,
				);
			}
			if (
				!Array.isArray(command.value) ||
				!command.value.every((entry) => typeof entry === "string")
			) {
				throw new CharacterCommandError(
					"INVALID_TEXT_FIELD",
					"Text field value must be an array of strings",
				);
			}
			return {
				...character,
				[command.field]: [...command.value],
			};
		}

		default: {
			const type = (command as { type?: string }).type ?? "unknown";
			throw new CharacterCommandError(
				"UNSUPPORTED_COMMAND",
				`Unsupported command: ${type}`,
			);
		}
	}
}
