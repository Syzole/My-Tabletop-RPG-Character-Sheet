import type { Character } from "@/types/character";
import {
	CURRENT_SCHEMA_VERSION,
	type CharacterRecord,
	type CharacterSummary,
} from "@/types/characterRecord";
import type { CharacterCommand } from "@/types/commands";
import {
	characterNotFound,
	defaultClock,
	defaultGenerateId,
	sortSummaries,
	toCharacterSummary,
	type CharacterRepository,
} from "@/storage/characterRepository";
import {
	decodeTaggedJson,
	encodeTaggedJson,
	migrateCharacterDocument,
} from "@/utils/characterCodec";
import { applyCharacterCommand } from "@/utils/characterCommands";
import { applySpeciesSpells } from "@/utils/speciesSpells";
import type { Species } from "@/types/species";
import type { CharacterSpellcasting } from "@/types/spellcasting";

export const LOCAL_CHARACTERS_STORAGE_KEY = "my-tabletop-rpg:characters:v1";

export interface LocalCharacterRepositoryOptions {
	generateId?: () => string;
	clock?: () => string;
	storageKey?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function invalid(message: string): Error {
	return new Error(`Stored character data is invalid: ${message}`);
}

function parseRecord(keyId: string, raw: unknown): CharacterRecord {
	if (!isRecord(raw)) throw invalid("record must be an object");
	if (raw.id !== keyId) throw invalid("record id does not match its key");
	if (
		typeof raw.schemaVersion !== "number" ||
		!Number.isInteger(raw.schemaVersion)
	) {
		throw invalid("schemaVersion must be an integer");
	}

	const migrated = migrateCharacterDocument(raw, raw.schemaVersion);
	if (!isRecord(migrated)) throw invalid("record must be an object");
	if (typeof migrated.ownerId !== "string" || migrated.ownerId === "") {
		throw invalid("ownerId must be a non-empty string");
	}
	if (
		typeof migrated.revision !== "number" ||
		!Number.isInteger(migrated.revision) ||
		migrated.revision < 1
	) {
		throw invalid("revision must be an integer >= 1");
	}
	if (
		typeof migrated.createdAt !== "string" ||
		typeof migrated.updatedAt !== "string"
	) {
		throw invalid("timestamps must be strings");
	}
	if (!isRecord(migrated.character)) {
		throw invalid("character must be an object");
	}
	const character = migrated.character;
	if (typeof character.name !== "string") {
		throw invalid("character.name must be a string");
	}
	if (typeof character.level !== "number" || !Number.isFinite(character.level)) {
		throw invalid("character.level must be a number");
	}
	if (
		!Array.isArray(character.classes) ||
		!character.classes.every(
			(entry) =>
				isRecord(entry) &&
				typeof entry.class === "string" &&
				typeof entry.level === "number",
		)
	) {
		throw invalid("character.classes must be an array of class entries");
	}

	const spellcasting = applySpeciesSpells(
		character.spellcasting as CharacterSpellcasting | undefined,
		character.race as Species | undefined,
		character.level,
	);
	if (spellcasting !== character.spellcasting) {
		character.spellcasting = spellcasting;
	}
	return migrated as unknown as CharacterRecord;
}

export class LocalCharacterRepository implements CharacterRepository {
	private readonly storage: Storage;
	private readonly storageKey: string;
	private readonly generateId: () => string;
	private readonly clock: () => string;

	constructor(
		storage: Storage,
		options: LocalCharacterRepositoryOptions = {},
	) {
		this.storage = storage;
		this.storageKey = options.storageKey ?? LOCAL_CHARACTERS_STORAGE_KEY;
		this.generateId = options.generateId ?? defaultGenerateId;
		this.clock = options.clock ?? defaultClock;
	}

	private assertStorage(): void {
		if (!this.storage || typeof this.storage.getItem !== "function") {
			throw new Error("localStorage is not available in this environment");
		}
	}

	// shortcut: browser localStorage only, single key per device; last-write-wins across tabs (upgrade when adding sync/backend)
	private loadRecords(): Record<string, CharacterRecord> {
		this.assertStorage();
		const raw = this.storage.getItem(this.storageKey);
		if (raw === null || raw === undefined) return {};

		let decoded: unknown;
		try {
			decoded = decodeTaggedJson(raw);
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			throw new Error(`Stored character data is corrupt: ${message}`);
		}
		if (!isRecord(decoded)) {
			throw invalid("storage document must be an object");
		}

		const records: Record<string, CharacterRecord> = {};
		for (const [id, rawRecord] of Object.entries(decoded)) {
			records[id] = parseRecord(id, rawRecord);
		}
		return records;
	}

	private saveRecords(records: Record<string, CharacterRecord>): void {
		this.storage.setItem(this.storageKey, encodeTaggedJson(records));
	}

	listForUser(actorId: string): Promise<CharacterSummary[]> {
		this.assertStorage();
		return Promise.resolve().then(() => {
			const records = this.loadRecords();
			const summaries = Object.values(records)
				.filter((record) => record.ownerId === actorId)
				.map(toCharacterSummary);
			return sortSummaries(summaries);
		});
	}

	get(actorId: string, id: string): Promise<CharacterRecord | null> {
		this.assertStorage();
		return Promise.resolve().then(() => {
			const record = this.loadRecords()[id];
			if (!record || record.ownerId !== actorId) return null;
			return structuredClone(record);
		});
	}

	create(actorId: string, character: Character): Promise<CharacterRecord> {
		this.assertStorage();
		return Promise.resolve().then(() => {
			const records = this.loadRecords();
			const now = this.clock();
			const record: CharacterRecord = {
				id: this.generateId(),
				ownerId: actorId,
				schemaVersion: CURRENT_SCHEMA_VERSION,
				revision: 1,
				character: structuredClone(character),
				createdAt: now,
				updatedAt: now,
			};
			records[record.id] = record;
			this.saveRecords(records);
			return structuredClone(record);
		});
	}

	applyCommand(
		actorId: string,
		id: string,
		command: CharacterCommand,
	): Promise<CharacterRecord> {
		this.assertStorage();
		return Promise.resolve().then(() => {
			const records = this.loadRecords();
			const existing = records[id];
			if (!existing || existing.ownerId !== actorId) throw characterNotFound(id);

			const next: CharacterRecord = {
				...existing,
				schemaVersion: CURRENT_SCHEMA_VERSION,
				revision: existing.revision + 1,
				character: applyCharacterCommand(existing.character, command),
				updatedAt: this.clock(),
			};
			records[id] = next;
			this.saveRecords(records);
			return structuredClone(next);
		});
	}

	delete(actorId: string, id: string): Promise<void> {
		this.assertStorage();
		return Promise.resolve().then(() => {
			const records = this.loadRecords();
			const existing = records[id];
			if (!existing || existing.ownerId !== actorId) throw characterNotFound(id);
			delete records[id];
			this.saveRecords(records);
		});
	}
}
