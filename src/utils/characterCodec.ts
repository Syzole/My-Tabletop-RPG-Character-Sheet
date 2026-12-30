import { CURRENT_SCHEMA_VERSION } from "@/types/characterRecord";

function isPlainObject(value: object): value is Record<string, unknown> {
	const proto = Object.getPrototypeOf(value);
	return proto === Object.prototype || proto === null;
}

function encodeValue(value: unknown, ancestors: Set<object>): unknown {
	if (value === null || typeof value !== "object") return value;

	if (ancestors.has(value)) {
		throw new Error("Cannot encode cyclic value as tagged JSON");
	}
	ancestors.add(value);
	try {
		if (value instanceof Set) {
			return {
				$type: "Set",
				values: [...value].map((item) => encodeValue(item, ancestors)),
			};
		}
		if (value instanceof Map) {
			return {
				$type: "Map",
				entries: [...value.entries()].map(([key, entryValue]) => [
					encodeValue(key, ancestors),
					encodeValue(entryValue, ancestors),
				]),
			};
		}
		if (Array.isArray(value)) {
			return value.map((item) => encodeValue(item, ancestors));
		}
		if (!isPlainObject(value)) {
			throw new Error("Unsupported value type in tagged JSON");
		}

		const encoded: Record<string, unknown> = {};
		for (const [key, entryValue] of Object.entries(value)) {
			if (entryValue === undefined) continue;
			encoded[key] = encodeValue(entryValue, ancestors);
		}
		if (Object.prototype.hasOwnProperty.call(encoded, "$type")) {
			return { $type: "Escaped", value: encoded };
		}
		return encoded;
	} finally {
		ancestors.delete(value);
	}
}

function decodePlainObject(raw: Record<string, unknown>): Record<string, unknown> {
	const decoded: Record<string, unknown> = {};
	for (const [key, entryValue] of Object.entries(raw)) {
		decoded[key] = decodeValue(entryValue);
	}
	return decoded;
}

function decodeValue(raw: unknown): unknown {
	if (raw === null || typeof raw !== "object") return raw;
	if (Array.isArray(raw)) return raw.map((item) => decodeValue(item));

	const obj = raw as Record<string, unknown>;
	if (!Object.prototype.hasOwnProperty.call(obj, "$type")) {
		return decodePlainObject(obj);
	}

	switch (obj.$type) {
		case "Set": {
			if (!Array.isArray(obj.values)) {
				throw new Error("Malformed tagged Set: missing values array");
			}
			return new Set(obj.values.map((item) => decodeValue(item)));
		}
		case "Map": {
			if (!Array.isArray(obj.entries)) {
				throw new Error("Malformed tagged Map: missing entries array");
			}
			const map = new Map<unknown, unknown>();
			for (const entry of obj.entries) {
				if (!Array.isArray(entry) || entry.length !== 2) {
					throw new Error("Malformed tagged Map: entries must be [key, value] pairs");
				}
				map.set(decodeValue(entry[0]), decodeValue(entry[1]));
			}
			return map;
		}
		case "Escaped": {
			if (
				obj.value === null ||
				typeof obj.value !== "object" ||
				Array.isArray(obj.value)
			) {
				throw new Error("Malformed tagged Escaped value: expected object value");
			}
			return decodePlainObject(obj.value as Record<string, unknown>);
		}
		default:
			throw new Error(`Unknown tagged value type: ${String(obj.$type)}`);
	}
}

export function encodeTaggedJson(value: unknown): string {
	const json = JSON.stringify(encodeValue(value, new Set()));
	if (json === undefined) {
		throw new Error("Value cannot be encoded as JSON");
	}
	return json;
}

export function decodeTaggedJson(json: string): unknown {
	return decodeValue(JSON.parse(json));
}

// shortcut: only schema version 1 exists; add sequential migration steps keyed by version when bumping CURRENT_SCHEMA_VERSION
export function migrateCharacterDocument(
	document: unknown,
	fromVersion: number,
): unknown {
	if (fromVersion === CURRENT_SCHEMA_VERSION) return document;
	throw new Error(
		`Unsupported character schema version ${fromVersion}; current version is ${CURRENT_SCHEMA_VERSION}`,
	);
}
