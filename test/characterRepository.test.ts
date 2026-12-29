import { describe, expect, it } from "vitest";
import type { Character } from "@/types/character";
import { CURRENT_SCHEMA_VERSION, DEV_USER_ID } from "@/types/characterRecord";
import { LocalCharacterRepository } from "@/storage/localCharacterRepository";
import { MemoryCharacterRepository } from "@/storage/memoryCharacterRepository";
import { encodeTaggedJson } from "@/utils/characterCodec";
import { makeCharacter } from "./fixtures";

const OTHER_USER_ID = "00000000-0000-0000-0000-000000000002";
const STORAGE_KEY = "test:characters";

class FakeStorage implements Storage {
	private readonly data = new Map<string, string>();

	get length(): number {
		return this.data.size;
	}

	clear(): void {
		this.data.clear();
	}

	getItem(key: string): string | null {
		return this.data.get(key) ?? null;
	}

	key(index: number): string | null {
		return [...this.data.keys()][index] ?? null;
	}

	removeItem(key: string): void {
		this.data.delete(key);
	}

	setItem(key: string, value: string): void {
		this.data.set(key, value);
	}
}

function makeSheetCharacter(overrides: Partial<Character> = {}): Character {
	return makeCharacter({
		name: "Rogue",
		playerName: "Player",
		alignment: "Chaotic Neutral",
		classes: [{ class: "Rogue", subclass: "Thief", level: 3 }],
		level: 3,
		background: {
			name: "Criminal",
			source: "PHB",
			proficiencies: {
				skills: [],
				languages: new Map<string, number>([["Thieves' Cant", 1]]),
				tools: new Set(["Thieves' tools"]),
			},
			gold: 0,
			startingItems: { automatic: {}, choices: [] },
		},
		proficiencies: {
			armor: new Set(["light"]),
			weapons: new Set(["simple", "martial"]),
			tools: new Set(["Thieves' tools"]),
			languages: new Set(["Common"]),
		},
		features: {
			Expertise: {
				name: "Expertise",
				type: "Passive",
				description: "Expertise",
				source: "Rogue",
				selection: new Set(["Stealth", "Perception"]),
			},
		},
		hitPoints: { current: 20, max: 24, temporary: 0 },
		hitDice: { d8: { total: 3, used: 0 } },
		deathSaves: { successes: 0, failures: 0, isStabilized: false },
		equipment: {},
		currency: {
			copper: 0,
			silver: 0,
			gold: 10,
			platinum: 0,
			electrum: 0,
		},
		notes: "old notes",
		...overrides,
	});
}

function sequence<T>(values: T[]): () => T {
	let index = 0;
	return () => {
		const value = values[Math.min(index, values.length - 1)];
		index += 1;
		return value;
	};
}

function makeLocalRepository(
	storage: Storage,
	ids: string[] = ["id-1"],
	times: string[] = ["2026-01-01T00:00:00.000Z"],
): LocalCharacterRepository {
	return new LocalCharacterRepository(storage, {
		storageKey: STORAGE_KEY,
		generateId: sequence(ids),
		clock: sequence(times),
	});
}

function expectSetAndMapValues(character: Character): void {
	expect(character.proficiencies.armor).toBeInstanceOf(Set);
	expect(character.proficiencies.weapons).toEqual(new Set(["simple", "martial"]));
	expect(character.background.proficiencies.languages).toBeInstanceOf(Map);
	expect(character.background.proficiencies.languages).toEqual(
		new Map<string, number>([["Thieves' Cant", 1]]),
	);
	expect(character.background.proficiencies.tools).toBeInstanceOf(Set);
	expect(character.features?.Expertise.selection).toBeInstanceOf(Set);
	expect(character.features?.Expertise.selection).toEqual(
		new Set(["Stealth", "Perception"]),
	);
}

describe("LocalCharacterRepository", () => {
	it("lists nothing on empty storage", async () => {
		const repo = makeLocalRepository(new FakeStorage());

		await expect(repo.listForUser(DEV_USER_ID)).resolves.toEqual([]);
	});

	it("creates, reads, and lists summaries sorted newest first with owner scoping", async () => {
		const storage = new FakeStorage();
		const repo = makeLocalRepository(
			storage,
			["rogue-1", "bard-2", "other-3"],
			[
				"2026-01-01T00:00:00.000Z",
				"2026-01-02T00:00:00.000Z",
				"2026-01-03T00:00:00.000Z",
			],
		);
		const rogue = makeSheetCharacter();
		const bard = makeSheetCharacter({
			name: "Bard",
			classes: [{ class: "Bard", level: 2 }],
			level: 2,
		});
		const other = makeSheetCharacter({ name: "Other" });

		const createdRogue = await repo.create(DEV_USER_ID, rogue);
		const createdBard = await repo.create(DEV_USER_ID, bard);
		await repo.create(OTHER_USER_ID, other);

		expect(createdRogue.id).toBe("rogue-1");
		expect(createdRogue.ownerId).toBe(DEV_USER_ID);
		expect(createdRogue.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
		expect(createdRogue.revision).toBe(1);
		expect(createdRogue.createdAt).toBe("2026-01-01T00:00:00.000Z");
		expect(createdRogue.updatedAt).toBe("2026-01-01T00:00:00.000Z");

		const stored = await repo.get(DEV_USER_ID, "rogue-1");
		expect(stored).not.toBeNull();
		expect(stored?.character.name).toBe("Rogue");
		expect(stored?.character).not.toBe(rogue);
		expectSetAndMapValues(stored!.character);

		expect(await repo.get(DEV_USER_ID, "missing")).toBeNull();
		expect(await repo.get(OTHER_USER_ID, "rogue-1")).toBeNull();
		expect(await repo.get(DEV_USER_ID, "other-3")).toBeNull();

		await expect(repo.listForUser(DEV_USER_ID)).resolves.toEqual([
			{
				id: "bard-2",
				name: "Bard",
				className: "Bard",
				level: 2,
				updatedAt: "2026-01-02T00:00:00.000Z",
			},
			{
				id: "rogue-1",
				name: "Rogue",
				className: "Rogue",
				subclass: "Thief",
				level: 3,
				updatedAt: "2026-01-01T00:00:00.000Z",
			},
		]);
		await expect(repo.listForUser(OTHER_USER_ID)).resolves.toEqual([
			{
				id: "other-3",
				name: "Other",
				className: "Rogue",
				subclass: "Thief",
				level: 3,
				updatedAt: "2026-01-03T00:00:00.000Z",
			},
		]);
		expect(createdBard.revision).toBe(1);
		expect(storage.getItem(STORAGE_KEY)).toContain('"$type":"Set"');
	});

	it("does not leak caller mutations in or out of storage", async () => {
		const storage = new FakeStorage();
		const repo = makeLocalRepository(storage);
		const input = makeSheetCharacter();

		await repo.create(DEV_USER_ID, input);
		input.name = "Mutated";
		input.proficiencies.armor.add("heavy");

		const firstRead = await repo.get(DEV_USER_ID, "id-1");
		expect(firstRead?.character.name).toBe("Rogue");
		expect(firstRead?.character.proficiencies.armor).toEqual(new Set(["light"]));

		firstRead!.character.name = "Mutated Read";
		firstRead!.character.proficiencies.armor.add("heavy");

		const secondRead = await repo.get(DEV_USER_ID, "id-1");
		expect(secondRead?.character.name).toBe("Rogue");
		expect(secondRead?.character.proficiencies.armor).toEqual(new Set(["light"]));
	});

	it("applies commands, persists changes, and increments revision and updatedAt", async () => {
		const storage = new FakeStorage();
		const repo = makeLocalRepository(
			storage,
			["id-1"],
			["2026-01-01T00:00:00.000Z", "2026-01-01T00:05:00.000Z"],
		);
		const input = makeSheetCharacter();
		await repo.create(DEV_USER_ID, input);

		const updated = await repo.applyCommand(DEV_USER_ID, "id-1", {
			type: "setNotes",
			notes: "hi",
		});

		expect(updated.id).toBe("id-1");
		expect(updated.revision).toBe(2);
		expect(updated.createdAt).toBe("2026-01-01T00:00:00.000Z");
		expect(updated.updatedAt).toBe("2026-01-01T00:05:00.000Z");
		expect(updated.character.notes).toBe("hi");
		expect(input.notes).toBe("old notes");
		expectSetAndMapValues(updated.character);

		const reloaded = await repo.get(DEV_USER_ID, "id-1");
		expect(reloaded?.revision).toBe(2);
		expect(reloaded?.updatedAt).toBe("2026-01-01T00:05:00.000Z");
		expect(reloaded?.character.notes).toBe("hi");
		expectSetAndMapValues(reloaded!.character);

		const summaries = await repo.listForUser(DEV_USER_ID);
		expect(summaries[0].updatedAt).toBe("2026-01-01T00:05:00.000Z");
	});

	it("rejects applying commands to unknown ids or another owner's record without writing", async () => {
		const storage = new FakeStorage();
		const repo = makeLocalRepository(storage);
		await repo.create(DEV_USER_ID, makeSheetCharacter());
		const rawBefore = storage.getItem(STORAGE_KEY);

		await expect(
			repo.applyCommand(DEV_USER_ID, "missing", { type: "setNotes", notes: "x" }),
		).rejects.toThrow(/not found/i);
		await expect(
			repo.applyCommand(OTHER_USER_ID, "id-1", { type: "setNotes", notes: "x" }),
		).rejects.toThrow(/not found/i);
		expect(storage.getItem(STORAGE_KEY)).toBe(rawBefore);
	});

	it("rejects invalid commands without writing or changing the record", async () => {
		const storage = new FakeStorage();
		const repo = makeLocalRepository(storage);
		await repo.create(DEV_USER_ID, makeSheetCharacter());
		const rawBefore = storage.getItem(STORAGE_KEY);

		await expect(
			repo.applyCommand(DEV_USER_ID, "id-1", {
				type: "setNotes",
				notes: 42 as unknown as string,
			}),
		).rejects.toThrow(/notes/i);
		expect(storage.getItem(STORAGE_KEY)).toBe(rawBefore);
		const record = await repo.get(DEV_USER_ID, "id-1");
		expect(record?.revision).toBe(1);
	});

	it("deletes owned records and rejects deleting missing or unowned records", async () => {
		const storage = new FakeStorage();
		const repo = makeLocalRepository(storage, ["id-1", "id-2"]);
		const rogue = makeSheetCharacter();
		await repo.create(DEV_USER_ID, rogue);
		await repo.create(OTHER_USER_ID, makeSheetCharacter({ name: "Other" }));

		await expect(repo.delete(OTHER_USER_ID, "id-1")).rejects.toThrow(/not found/i);
		expect(await repo.get(DEV_USER_ID, "id-1")).not.toBeNull();
		await expect(repo.delete(DEV_USER_ID, "missing")).rejects.toThrow(/not found/i);

		await repo.delete(DEV_USER_ID, "id-1");
		expect(await repo.get(DEV_USER_ID, "id-1")).toBeNull();
		await expect(repo.listForUser(DEV_USER_ID)).resolves.toEqual([]);
		expect(await repo.get(OTHER_USER_ID, "id-2")).not.toBeNull();
	});

	it("uses a deterministic tie-breaker when summaries share updatedAt", async () => {
		const storage = new FakeStorage();
		const sameTime = "2026-01-01T00:00:00.000Z";
		const repo = makeLocalRepository(
			storage,
			["b-id", "a-id"],
			[sameTime, sameTime],
		);
		await repo.create(DEV_USER_ID, makeSheetCharacter({ name: "B" }));
		await repo.create(DEV_USER_ID, makeSheetCharacter({ name: "A" }));

		const summaries = await repo.listForUser(DEV_USER_ID);
		expect(summaries.map((summary) => summary.id)).toEqual(["a-id", "b-id"]);
	});

	it("rejects corrupt JSON with a clear error and never overwrites raw storage", async () => {
		const storage = new FakeStorage();
		const repo = makeLocalRepository(storage, ["new-id"]);
		storage.setItem(STORAGE_KEY, "{not valid json");

		await expect(repo.get(DEV_USER_ID, "id-1")).rejects.toThrow(/corrupt/i);
		await expect(repo.listForUser(DEV_USER_ID)).rejects.toThrow(/corrupt/i);
		await expect(
			repo.applyCommand(DEV_USER_ID, "id-1", { type: "setNotes", notes: "x" }),
		).rejects.toThrow(/corrupt/i);
		await expect(
			repo.create(DEV_USER_ID, makeSheetCharacter()),
		).rejects.toThrow(/corrupt/i);
		expect(storage.getItem(STORAGE_KEY)).toBe("{not valid json");
	});

	it("rejects bad record shapes with a clear error and never overwrites raw storage", async () => {
		const storage = new FakeStorage();
		const repo = makeLocalRepository(storage);
		const malformedByKey = (record: unknown) =>
			encodeTaggedJson({ "bad-id": record });
		const baseRecord = {
			id: "bad-id",
			ownerId: DEV_USER_ID,
			schemaVersion: CURRENT_SCHEMA_VERSION,
			revision: 1,
			character: makeSheetCharacter(),
			createdAt: "2026-01-01T00:00:00.000Z",
			updatedAt: "2026-01-01T00:00:00.000Z",
		};
		const cases = [
			null,
			"not a record",
			{ ...baseRecord, character: null },
			{ ...baseRecord, character: { name: 42, level: 1, classes: [] } },
			{ ...baseRecord, revision: 0 },
			{ ...baseRecord, revision: "1" },
			{ ...baseRecord, id: "different-id" },
			{ ...baseRecord, schemaVersion: "1" },
		];

		for (const badRecord of cases) {
			const raw = malformedByKey(badRecord);
			storage.setItem(STORAGE_KEY, raw);

			await expect(repo.get(DEV_USER_ID, "bad-id")).rejects.toThrow(
				/invalid|corrupt/i,
			);
			await expect(repo.listForUser(DEV_USER_ID)).rejects.toThrow(
				/invalid|corrupt/i,
			);
			expect(storage.getItem(STORAGE_KEY)).toBe(raw);
		}
	});

	it("rejects unknown or newer schema versions without overwriting raw storage", async () => {
		const storage = new FakeStorage();
		const repo = makeLocalRepository(storage);

		for (const schemaVersion of [CURRENT_SCHEMA_VERSION + 1, 0, 999]) {
			const raw = encodeTaggedJson({
				"future-id": {
					id: "future-id",
					ownerId: DEV_USER_ID,
					schemaVersion,
					revision: 1,
					character: makeSheetCharacter(),
					createdAt: "2026-01-01T00:00:00.000Z",
					updatedAt: "2026-01-01T00:00:00.000Z",
				},
			});
			storage.setItem(STORAGE_KEY, raw);

			await expect(repo.get(DEV_USER_ID, "future-id")).rejects.toThrow(
				/schema version/i,
			);
			await expect(
				repo.applyCommand(DEV_USER_ID, "future-id", {
					type: "setNotes",
					notes: "x",
				}),
			).rejects.toThrow(/schema version/i);
			expect(storage.getItem(STORAGE_KEY)).toBe(raw);
		}
	});
});

describe("MemoryCharacterRepository", () => {
	function makeMemoryRepository(
		ids: string[] = ["id-1"],
		times: string[] = ["2026-01-01T00:00:00.000Z"],
	): MemoryCharacterRepository {
		return new MemoryCharacterRepository({
			generateId: sequence(ids),
			clock: sequence(times),
		});
	}

	it("clones records on create/get/apply/list", async () => {
		const repo = makeMemoryRepository(
			["id-1"],
			["2026-01-01T00:00:00.000Z", "2026-01-01T00:05:00.000Z"],
		);
		const input = makeSheetCharacter();

		const created = await repo.create(DEV_USER_ID, input);
		input.name = "Mutated Input";
		input.proficiencies.armor.add("heavy");
		created.character.name = "Mutated Created";
		created.character.proficiencies.armor.add("heavy");

		const firstRead = await repo.get(DEV_USER_ID, "id-1");
		expect(firstRead?.character.name).toBe("Rogue");
		expect(firstRead?.character.proficiencies.armor).toEqual(new Set(["light"]));
		expectSetAndMapValues(firstRead!.character);

		firstRead!.character.name = "Mutated Read";
		firstRead!.character.proficiencies.armor.add("heavy");
		expect((await repo.get(DEV_USER_ID, "id-1"))?.character.name).toBe("Rogue");

		const updated = await repo.applyCommand(DEV_USER_ID, "id-1", {
			type: "setNotes",
			notes: "hi",
		});
		expect(updated.revision).toBe(2);
		expect(updated.updatedAt).toBe("2026-01-01T00:05:00.000Z");
		expect(updated.character.notes).toBe("hi");
		expectSetAndMapValues(updated.character);
		updated.character.proficiencies.armor.add("heavy");

		const afterApply = await repo.get(DEV_USER_ID, "id-1");
		expect(afterApply?.revision).toBe(2);
		expect(afterApply?.character.notes).toBe("hi");
		expect(afterApply?.character.proficiencies.armor).toEqual(new Set(["light"]));
		expectSetAndMapValues(afterApply!.character);

		const summaries = await repo.listForUser(DEV_USER_ID);
		expect(summaries).toEqual([
			{
				id: "id-1",
				name: "Rogue",
				className: "Rogue",
				subclass: "Thief",
				level: 3,
				updatedAt: "2026-01-01T00:05:00.000Z",
			},
		]);
	});

	it("enforces owner scoping and deletion", async () => {
		const repo = makeMemoryRepository(["id-1", "id-2"]);
		await repo.create(DEV_USER_ID, makeSheetCharacter());
		await repo.create(OTHER_USER_ID, makeSheetCharacter({ name: "Other" }));

		expect(await repo.get(DEV_USER_ID, "missing")).toBeNull();
		expect(await repo.get(DEV_USER_ID, "id-2")).toBeNull();
		await expect(repo.listForUser(DEV_USER_ID)).resolves.toHaveLength(1);

		await expect(
			repo.applyCommand(OTHER_USER_ID, "id-1", { type: "setNotes", notes: "x" }),
		).rejects.toThrow(/not found/i);
		await expect(repo.delete(OTHER_USER_ID, "id-1")).rejects.toThrow(
			/not found/i,
		);

		await repo.delete(DEV_USER_ID, "id-1");
		expect(await repo.get(DEV_USER_ID, "id-1")).toBeNull();
		expect(await repo.get(OTHER_USER_ID, "id-2")).not.toBeNull();
	});

	it("returns independent copies of seeded records between repositories", async () => {
		const first = makeMemoryRepository();
		const created = await first.create(DEV_USER_ID, makeSheetCharacter());
		const second = makeMemoryRepository(["copy-1"]);
		const copy = await second.create(DEV_USER_ID, created.character);

		copy.character.name = "Changed";
		expect((await first.get(DEV_USER_ID, "id-1"))?.character.name).toBe("Rogue");
		expect(
			(await second.get(DEV_USER_ID, "copy-1"))?.character.name,
		).toBe("Rogue");
		expect(created.character.name).toBe("Rogue");
	});
});
