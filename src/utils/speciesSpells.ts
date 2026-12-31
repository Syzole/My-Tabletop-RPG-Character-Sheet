import { PHB_SPELLS } from "@/constants/spells";
import { species as SPECIES_DATA } from "@/private-assets/data/species";
import type { Species, SpeciesSpellGrant } from "@/types/species";
import type { CharacterSpellEntry, CharacterSpellcasting } from "@/types/spellcasting";
import { calculateProficiencyBonus } from "./proficiency";

const PHB_SPELL_KEYS = new Map(
	Object.keys(PHB_SPELLS).map((name) => [name.toLowerCase(), name]),
);

export function getSpeciesSpellGrants(species: Species | undefined): SpeciesSpellGrant[] {
	if (!species) return [];
	if (species.spellGrants?.length) return species.spellGrants;

	// Saved characters created before spell grants existed carry the old race shape.
	const direct = SPECIES_DATA[species.name];
	if (direct) return direct.spellGrants ?? [];

	for (const parent of Object.values(SPECIES_DATA)) {
		for (const sub of Object.values(parent.subspecies ?? {})) {
			if (`${sub.name} ${parent.name}`.trim() === species.name) {
				return [...(parent.spellGrants ?? []), ...(sub.spellGrants ?? [])];
			}
		}
	}
	return [];
}

function buildFreeCasts(
	grant: SpeciesSpellGrant,
	totalLevel: number,
	allowSlots: boolean,
): NonNullable<CharacterSpellEntry["freeCasts"]> {
	if (grant.kind === "atWill") {
		return { max: 1, used: 0, reset: "other", atWill: true };
	}
	return {
		max: grant.max === "pb" ? calculateProficiencyBonus(totalLevel) : (grant.max ?? 1),
		used: 0,
		reset: grant.reset ?? "longRest",
		...(allowSlots ? { canUseSlotsAfterFreeCasts: true } : {}),
	};
}

export function applySpeciesSpells(
	spellcasting: CharacterSpellcasting | undefined,
	species: Species | undefined,
	totalLevel: number,
): CharacterSpellcasting | undefined {
	const eligible = getSpeciesSpellGrants(species)
		.filter((grant) => grant.level <= totalLevel)
		.flatMap((grant) => {
			const spellKey = PHB_SPELL_KEYS.get(grant.spell.toLowerCase());
			return spellKey ? [{ grant, spellKey }] : [];
		});
	if (eligible.length === 0) return spellcasting;

	const spells: Record<string, CharacterSpellEntry> = { ...(spellcasting?.spells ?? {}) };
	let changed = false;

	for (const { grant, spellKey } of eligible) {
		const existing = spells[spellKey];
		if (!existing) {
			const entry: CharacterSpellEntry = {
				spell: PHB_SPELLS[spellKey],
				source: "Race",
				ability: grant.ability,
			};
			if (grant.kind !== "cantrip") {
				entry.freeCasts = buildFreeCasts(grant, totalLevel, grant.canUseSlotsAfterFreeCasts === true);
			}
			spells[spellKey] = entry;
			changed = true;
			continue;
		}
		if (grant.kind === "cantrip") continue;

		if (existing.source === "Race" && existing.freeCasts) {
			const canUseSlots =
				existing.freeCasts.canUseSlotsAfterFreeCasts === true ||
				grant.canUseSlotsAfterFreeCasts === true;
			const freeCasts = {
				...buildFreeCasts(grant, totalLevel, canUseSlots),
				used: existing.freeCasts.used,
			};
			if (JSON.stringify(existing.freeCasts) !== JSON.stringify(freeCasts)) {
				spells[spellKey] = { ...existing, freeCasts };
				changed = true;
			}
			continue;
		}

		// A class/feat spell also granted by the species keeps its slot casting and gains the free cast.
		if (!existing.freeCasts) {
			spells[spellKey] = {
				...existing,
				freeCasts: buildFreeCasts(grant, totalLevel, true),
			};
			changed = true;
		}
	}

	if (!changed) return spellcasting;
	return { ...(spellcasting ?? { spells: {} }), spells };
}
