import { afterEach, describe, expect, it, vi } from "vitest";

function makeStorage(): Storage {
	const data = new Map<string, string>();
	return {
		get length() {
			return data.size;
		},
		clear: () => data.clear(),
		getItem: (key) => (data.has(key) ? data.get(key)! : null),
		key: (index) => Array.from(data.keys())[index] ?? null,
		removeItem: (key) => {
			data.delete(key);
		},
		setItem: (key, value) => {
			data.set(key, String(value));
		},
	};
}

afterEach(() => {
	vi.unstubAllGlobals();
	vi.resetModules();
});

describe("getWebCharacterRepository", () => {
	it("throws when localStorage is unavailable", async () => {
		vi.resetModules();
		vi.stubGlobal("localStorage", undefined);
		const { getWebCharacterRepository } = await import("@/storage/index");

		expect(() => getWebCharacterRepository()).toThrow(
			"localStorage is not available in this environment",
		);
	});

	it("caches one LocalCharacterRepository backed by localStorage", async () => {
		vi.resetModules();
		vi.stubGlobal("localStorage", makeStorage());
		const { getWebCharacterRepository } = await import("@/storage/index");
		const { LocalCharacterRepository } = await import(
			"@/storage/localCharacterRepository"
		);

		const first = getWebCharacterRepository();
		const second = getWebCharacterRepository();

		expect(first).toBe(second);
		expect(first).toBeInstanceOf(LocalCharacterRepository);
	});
});
