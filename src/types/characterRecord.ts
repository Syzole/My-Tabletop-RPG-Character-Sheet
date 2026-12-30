import type { Character } from "@/types/character";

export const CURRENT_SCHEMA_VERSION = 1;
export const DEV_USER_ID = "00000000-0000-0000-0000-000000000001";

export interface CharacterRecord {
	id: string;
	ownerId: string;
	schemaVersion: number;
	revision: number;
	character: Character;
	createdAt: string;
	updatedAt: string;
}

export interface CharacterSummary {
	id: string;
	name: string;
	className: string;
	subclass?: string;
	level: number;
	updatedAt: string;
}
