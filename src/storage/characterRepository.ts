import type { Character } from "@/types/character";
import type {
	CharacterRecord,
	CharacterSummary,
} from "@/types/characterRecord";
import type { CharacterCommand } from "@/types/commands";

export interface CharacterRepository {
	listForUser(actorId: string): Promise<CharacterSummary[]>;
	get(actorId: string, id: string): Promise<CharacterRecord | null>;
	create(actorId: string, character: Character): Promise<CharacterRecord>;
	applyCommand(
		actorId: string,
		id: string,
		command: CharacterCommand,
	): Promise<CharacterRecord>;
	delete(actorId: string, id: string): Promise<void>;
}

export function toCharacterSummary(record: CharacterRecord): CharacterSummary {
	const primaryClass = record.character.classes?.[0];
	const summary: CharacterSummary = {
		id: record.id,
		name: record.character.name,
		className: primaryClass?.class ?? "",
		level: record.character.level,
		updatedAt: record.updatedAt,
	};
	if (primaryClass?.subclass) summary.subclass = primaryClass.subclass;
	return summary;
}

export function sortSummaries(
	summaries: CharacterSummary[],
): CharacterSummary[] {
	return [...summaries].sort((a, b) => {
		const byUpdatedAt = b.updatedAt.localeCompare(a.updatedAt);
		return byUpdatedAt !== 0 ? byUpdatedAt : a.id.localeCompare(b.id);
	});
}

export function characterNotFound(id: string): Error {
	return new Error(`Character not found: ${id}`);
}

export function defaultGenerateId(): string {
	return globalThis.crypto.randomUUID();
}

export function defaultClock(): string {
	return new Date().toISOString();
}
