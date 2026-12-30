import { describe, expect, it } from "vitest";
import { CURRENT_SCHEMA_VERSION } from "@/types/characterRecord";
import {
	decodeTaggedJson,
	encodeTaggedJson,
	migrateCharacterDocument,
} from "@/utils/characterCodec";

describe("tagged JSON codec", () => {
	it("round trips nested Set and Map values to real Set and Map instances", () => {
		const value = {
			name: "Rogue",
			proficiencies: {
				armor: new Set(["light", "medium"]),
				tools: new Set<string>(),
			},
			background: {
				proficiencies: {
					languages: new Map<string, number>([
						["Elvish", 2],
						["Dwarvish", 1],
					]),
				},
			},
			features: {
				Expertise: { selection: new Set(["stealth", "perception"]) },
			},
			equipment: {
				bag: { containedItems: new Set([{ name: "Rope", properties: new Set(["light"]) }]) },
			},
			complexMap: new Map<unknown, unknown>([[{ id: 1 }, new Set([1, 2])]]),
		};

		const decoded = decodeTaggedJson(encodeTaggedJson(value)) as typeof value;

		expect(decoded).toEqual(value);
		expect(decoded.proficiencies.armor).toBeInstanceOf(Set);
		expect(decoded.proficiencies.tools).toBeInstanceOf(Set);
		expect(decoded.background.proficiencies.languages).toBeInstanceOf(Map);
		expect(decoded.features.Expertise.selection).toBeInstanceOf(Set);
		const contained = [...decoded.equipment.bag.containedItems][0] as {
			name: string;
			properties: Set<string>;
		};
		expect(contained.properties).toBeInstanceOf(Set);
		expect(decoded.complexMap).toBeInstanceOf(Map);
		const mapKey = [...decoded.complexMap.keys()][0];
		expect(mapKey).toEqual({ id: 1 });
		const mapValue = [...decoded.complexMap.values()][0];
		expect(mapValue).toBeInstanceOf(Set);
		expect(mapValue).toEqual(new Set([1, 2]));
	});

	it("escapes and rehydrates objects with an own $type key", () => {
		const value = {
			$type: "Custom",
			metadata: { $type: "Set", values: ["not", "a", "set"] },
			nested: { $type: "Escaped", value: 1 },
			selection: new Set(["a"]),
		};

		const json = encodeTaggedJson(value);
		expect(json).toContain('"$type":"Escaped"');

		const decoded = decodeTaggedJson(json);

		expect(decoded).toEqual(value);
		expect((decoded as typeof value).metadata).not.toBeInstanceOf(Set);
		expect((decoded as typeof value).metadata).toEqual({
			$type: "Set",
			values: ["not", "a", "set"],
		});
		expect((decoded as typeof value).selection).toBeInstanceOf(Set);
	});

	it("omits undefined object properties", () => {
		const json = encodeTaggedJson({
			keep: 1,
			drop: undefined,
			nested: { keep: "yes", drop: undefined },
		});

		expect(JSON.parse(json)).toEqual({ keep: 1, nested: { keep: "yes" } });
		const decoded = decodeTaggedJson(json) as Record<string, unknown>;
		expect(Object.prototype.hasOwnProperty.call(decoded, "drop")).toBe(false);
		expect(
			Object.prototype.hasOwnProperty.call(decoded.nested as object, "drop"),
		).toBe(false);
	});

	it("throws on malformed JSON", () => {
		expect(() => decodeTaggedJson("{not json")).toThrow();
	});

	it("throws on unknown $type values", () => {
		expect(() => decodeTaggedJson(JSON.stringify({ $type: "Widget" }))).toThrow(
			/unknown/i,
		);
	});

	it("throws on missing or malformed tagged arrays", () => {
		expect(() => decodeTaggedJson(JSON.stringify({ $type: "Set" }))).toThrow();
		expect(() =>
			decodeTaggedJson(JSON.stringify({ $type: "Set", values: "nope" })),
		).toThrow();
		expect(() => decodeTaggedJson(JSON.stringify({ $type: "Map" }))).toThrow();
		expect(() =>
			decodeTaggedJson(JSON.stringify({ $type: "Map", entries: "nope" })),
		).toThrow();
		expect(() =>
			decodeTaggedJson(JSON.stringify({ $type: "Map", entries: [["only-key"]] })),
		).toThrow();
	});

	it("throws on cycles while encoding", () => {
		const cyclic: Record<string, unknown> = {};
		cyclic.self = cyclic;
		expect(() => encodeTaggedJson(cyclic)).toThrow(/cyclic/i);
	});

	it("returns the document unchanged when migrating the current version", () => {
		const document = { x: 1 };
		expect(migrateCharacterDocument(document, CURRENT_SCHEMA_VERSION)).toBe(document);
		expect(CURRENT_SCHEMA_VERSION).toBe(1);
	});

	it("throws for unsupported or newer schema versions", () => {
		expect(() => migrateCharacterDocument({ x: 1 }, CURRENT_SCHEMA_VERSION + 1)).toThrow();
		expect(() => migrateCharacterDocument({ x: 1 }, 0)).toThrow();
	});
});
