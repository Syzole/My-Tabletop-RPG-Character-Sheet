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
import { applyCharacterCommand } from "@/utils/characterCommands";

export interface MemoryCharacterRepositoryOptions {
	generateId?: () => string;
	clock?: () => string;
}

export class MemoryCharacterRepository implements CharacterRepository {
	private readonly records = new Map<string, CharacterRecord>();
	private readonly generateId: () => string;
	private readonly clock: () => string;

	constructor(options: MemoryCharacterRepositoryOptions = {}) {
		this.generateId = options.generateId ?? defaultGenerateId;
		this.clock = options.clock ?? defaultClock;
	}

	private findOwned(actorId: string, id: string): CharacterRecord | undefined {
		const record = this.records.get(id);
		return record && record.ownerId === actorId ? record : undefined;
	}

	async listForUser(actorId: string): Promise<CharacterSummary[]> {
		const summaries = [...this.records.values()]
			.filter((record) => record.ownerId === actorId)
			.map(toCharacterSummary);
		return sortSummaries(summaries);
	}

	async get(actorId: string, id: string): Promise<CharacterRecord | null> {
		const record = this.findOwned(actorId, id);
		return record ? structuredClone(record) : null;
	}

	async create(actorId: string, character: Character): Promise<CharacterRecord> {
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
		this.records.set(record.id, record);
		return structuredClone(record);
	}

	async applyCommand(
		actorId: string,
		id: string,
		command: CharacterCommand,
	): Promise<CharacterRecord> {
		const existing = this.findOwned(actorId, id);
		if (!existing) throw characterNotFound(id);

		const nextCharacter = applyCharacterCommand(
			structuredClone(existing.character),
			command,
		);
		const next: CharacterRecord = {
			...existing,
			schemaVersion: CURRENT_SCHEMA_VERSION,
			revision: existing.revision + 1,
			character: nextCharacter,
			updatedAt: this.clock(),
		};
		this.records.set(id, structuredClone(next));
		return structuredClone(next);
	}

	async delete(actorId: string, id: string): Promise<void> {
		if (!this.findOwned(actorId, id)) throw characterNotFound(id);
		this.records.delete(id);
	}
}
