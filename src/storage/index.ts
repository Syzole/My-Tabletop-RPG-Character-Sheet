import type { CharacterRepository } from "@/storage/characterRepository";
import { LocalCharacterRepository } from "@/storage/localCharacterRepository";

let webRepository: CharacterRepository | null = null;

export function getWebCharacterRepository(): CharacterRepository {
	if (webRepository) return webRepository;

	let storage: Storage;
	try {
		storage = globalThis.localStorage;
	} catch {
		throw new Error("localStorage is not available in this environment");
	}
	if (!storage) {
		throw new Error("localStorage is not available in this environment");
	}

	webRepository = new LocalCharacterRepository(storage);
	return webRepository;
}
