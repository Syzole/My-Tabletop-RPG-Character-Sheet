import { ALIGNMENTS } from "@/constants/alignments";
import type { Character } from "@/types/character";
import type {
	CharacterCommand,
	CurrencyKey,
	TextFieldKey,
} from "@/types/commands";
import type { Armor, Item } from "@/types/item";
import { addFeat, removeFeat } from "@/utils/feats";
import {
	FeatureError,
	rechargeFeature,
	restoreFeatureCharge,
	setFeatureUsedThisTurn,
	useFeatureCharge,
} from "@/utils/feature";
import { takeLongRest, takeShortRest } from "@/utils/rest";
import { applyLevelUp } from "@/utils/levelUp";
import {
	castSpell,
	restoreLeveledSpellSlot,
	restorePactSpellSlot,
} from "@/utils/spell";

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

function runFeatureAction(action: () => Character): Character {
	try {
		return action();
	} catch (error) {
		if (error instanceof FeatureError) {
			throw new CharacterCommandError(error.code, error.message);
		}
		throw error;
	}
}

function isArmorItem(item: Item): item is Armor {
	return "armorClass" in item && "type" in item && item.type !== "shield";
}

function hasItem(character: Character, key: string): boolean {
	return Object.prototype.hasOwnProperty.call(character.equipment, key);
}

function armorMatches(armor: Armor, item: Item): boolean {
	return (
		isArmorItem(item) &&
		armor.name === item.name &&
		armor.armorClass === item.armorClass &&
		armor.type === item.type
	);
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

		case "addItem": {
			if (typeof command.name !== "string" || command.name.trim() === "") {
				throw new CharacterCommandError(
					"INVALID_ITEM_NAME",
					"Item name must be a non-empty string",
				);
			}
			if (
				typeof command.item !== "object" ||
				command.item === null ||
				Array.isArray(command.item)
			) {
				throw new CharacterCommandError("INVALID_ITEM", "Item must be an object");
			}
			const equipment = { ...character.equipment };
			const incoming = structuredClone(command.item);
			const existing = equipment[command.name];
			if (existing === undefined) {
				equipment[command.name] = incoming;
				return { ...character, equipment };
			}
			if (
				existing.name === incoming.name &&
				typeof existing.quantity === "number" &&
				typeof incoming.quantity === "number"
			) {
				equipment[command.name] = {
					...existing,
					quantity: existing.quantity + incoming.quantity,
				};
				return { ...character, equipment };
			}
			// Deterministic collision key: first free `<name><n>` with n starting at 2.
			let suffix = 2;
			while (
				Object.prototype.hasOwnProperty.call(equipment, `${command.name}${suffix}`)
			) {
				suffix += 1;
			}
			equipment[`${command.name}${suffix}`] = incoming;
			return { ...character, equipment };
		}

		case "updateItemQuantity": {
			assertInteger(
				command.quantity,
				1,
				"INVALID_QUANTITY",
				"Quantity",
			);
			if (!hasItem(character, command.key)) {
				throw new CharacterCommandError(
					"ITEM_NOT_FOUND",
					`Item not found: ${command.key}`,
				);
			}
			return {
				...character,
				equipment: {
					...character.equipment,
					[command.key]: {
						...character.equipment[command.key],
						quantity: command.quantity,
					},
				},
			};
		}

		case "removeItem": {
			if (!hasItem(character, command.key)) {
				throw new CharacterCommandError(
					"ITEM_NOT_FOUND",
					`Item not found: ${command.key}`,
				);
			}
			const removed = character.equipment[command.key];
			const equipment = { ...character.equipment };
			delete equipment[command.key];
			const next: Character = { ...character, equipment };
			if (character.armor && armorMatches(character.armor, removed)) {
				delete next.armor;
			}
			return next;
		}

		case "setItemEquipped": {
			if (typeof command.equipped !== "boolean") {
				throw new CharacterCommandError(
					"INVALID_EQUIPPED",
					"Equipped must be a boolean",
				);
			}
			if (!hasItem(character, command.key)) {
				throw new CharacterCommandError(
					"ITEM_NOT_FOUND",
					`Item not found: ${command.key}`,
				);
			}
			const item = character.equipment[command.key];
			const equipment = { ...character.equipment };
			if (!isArmorItem(item)) {
				equipment[command.key] = { ...item, equipped: command.equipped };
				return { ...character, equipment };
			}
			if (command.equipped) {
				for (const [key, other] of Object.entries(equipment)) {
					if (
						key !== command.key &&
						isArmorItem(other) &&
						other.equipped
					) {
						equipment[key] = { ...other, equipped: false };
					}
				}
				const nextArmor: Armor = { ...structuredClone(item), equipped: true };
				equipment[command.key] = nextArmor;
				return {
					...character,
					equipment,
					armor: structuredClone(nextArmor),
				};
			}
			equipment[command.key] = { ...item, equipped: false };
			const next: Character = { ...character, equipment };
			if (character.armor && armorMatches(character.armor, item)) {
				delete next.armor;
			}
			return next;
		}

		case "addFeat": {
			if (
				typeof command.featName !== "string" ||
				command.featName.trim() === ""
			) {
				throw new CharacterCommandError(
					"INVALID_FEAT_NAME",
					"Feat name must be a non-empty string",
				);
			}
			if (
				command.abilityPicks !== undefined &&
				(typeof command.abilityPicks !== "object" ||
					command.abilityPicks === null ||
					Array.isArray(command.abilityPicks))
			) {
				throw new CharacterCommandError(
					"INVALID_ABILITY_PICKS",
					"Ability picks must be an object",
				);
			}
			try {
				return addFeat(character, command.featName, command.abilityPicks);
			} catch (error) {
				throw new CharacterCommandError(
					"INVALID_FEAT",
					error instanceof Error ? error.message : "Invalid feat",
				);
			}
		}

		case "removeFeat": {
			if (
				typeof command.featKey !== "string" ||
				command.featKey.trim() === ""
			) {
				throw new CharacterCommandError(
					"INVALID_FEAT_KEY",
					"Feat key must be a non-empty string",
				);
			}
			if (
				!Object.prototype.hasOwnProperty.call(
					character.feats ?? {},
					command.featKey,
				)
			) {
				throw new CharacterCommandError(
					"FEAT_NOT_FOUND",
					`Feat not found: ${command.featKey}`,
				);
			}
			return removeFeat(character, command.featKey);
		}

		case "useFeatureCharge": {
			return runFeatureAction(() =>
				useFeatureCharge(character, command.featureKey),
			);
		}

		case "restoreFeatureCharge": {
			return runFeatureAction(() =>
				restoreFeatureCharge(character, command.featureKey),
			);
		}

		case "rechargeFeature": {
			return runFeatureAction(() =>
				rechargeFeature(character, command.featureKey),
			);
		}

		case "setFeatureUsedThisTurn": {
			if (typeof command.usedThisTurn !== "boolean") {
				throw new CharacterCommandError(
					"INVALID_USED_THIS_TURN",
					"usedThisTurn must be a boolean",
				);
			}
			return runFeatureAction(() =>
				setFeatureUsedThisTurn(
					character,
					command.featureKey,
					command.usedThisTurn,
				),
			);
		}

		case "castSpell": {
			if (
				command.method !== "slots" &&
				command.method !== "pact" &&
				command.method !== "free"
			) {
				throw new CharacterCommandError(
					"SPELL_CAST_FAILED",
					`Unknown cast method: ${String(command.method)}`,
				);
			}
			if (typeof command.spellName !== "string" || command.spellName === "") {
				throw new CharacterCommandError(
					"SPELL_CAST_FAILED",
					"Spell name must be a non-empty string",
				);
			}
			const next = castSpell(
				character,
				command.method,
				command.spellName,
				command.castLevel,
			);
			if (!next) {
				throw new CharacterCommandError(
					"SPELL_CAST_FAILED",
					`Could not cast spell: ${command.spellName}`,
				);
			}
			return next === character ? { ...character } : next;
		}

		case "restoreSpellSlot": {
			if (!Number.isInteger(command.slotLevel) || command.slotLevel < 1) {
				throw new CharacterCommandError(
					"INVALID_SPELL_SLOT",
					"Slot level must be an integer >= 1",
				);
			}
			const next = restoreLeveledSpellSlot(character, command.slotLevel);
			if (!next) {
				throw new CharacterCommandError(
					"SPELL_RESTORE_FAILED",
					`No used spell slot at level ${command.slotLevel}`,
				);
			}
			return next;
		}

		case "restorePactSpellSlot": {
			const next = restorePactSpellSlot(character);
			if (!next) {
				throw new CharacterCommandError(
					"SPELL_RESTORE_FAILED",
					"No used pact spell slot",
				);
			}
			return next;
		}

		case "shortRest":
			return takeShortRest(character);

		case "longRest":
			return takeLongRest(character);

		case "levelUp": {
			if (
				typeof command.decisions !== "object" ||
				command.decisions === null ||
				Array.isArray(command.decisions)
			) {
				throw new CharacterCommandError(
					"INVALID_LEVEL_UP",
					"Level-up decisions must be an object",
				);
			}
			try {
				return applyLevelUp(character, command.decisions);
			} catch (error) {
				if (error instanceof CharacterCommandError) throw error;
				throw new CharacterCommandError(
					"INVALID_LEVEL_UP",
					error instanceof Error ? error.message : String(error),
				);
			}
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
