import { XPHB_FEATS } from "@/constants/feats";
import type { Character } from "@/types/character";
import type { AbilityKey, FeatAbilityOption, FeatMetadata } from "@/types/feat";
import type { Feature } from "@/types/feature";
import { cloneFeatureInstance } from "@/utils/featureUnlocks";

function getMetadata(feature: Feature): FeatMetadata | undefined {
	return feature.metadata as FeatMetadata | undefined;
}

function selectAbilityOption(
	options: FeatAbilityOption[],
	picks: Partial<Record<AbilityKey, number>>,
): FeatAbilityOption {
	const entries = Object.entries(picks) as [AbilityKey, number][];
	const option = options.find(
		(candidate) =>
			entries.length === candidate.count &&
			entries.every(([key, value]) => candidate.from.includes(key) && value === candidate.amount),
	);
	if (!option) throw new Error("Ability picks do not match any option for this feat");
	return option;
}

export function addFeat(
	character: Character,
	featName: string,
	abilityPicks?: Partial<Record<AbilityKey, number>>,
): Character {
	const catalogFeat = XPHB_FEATS[featName];
	if (!catalogFeat) throw new Error(`Unknown feat: ${featName}`);
	if (character.feats?.[featName]) throw new Error(`Feat already owned: ${featName}`);

	const feat = cloneFeatureInstance(catalogFeat);
	const metadata = getMetadata(feat);
	const picks = abilityPicks ?? {};
	const pickEntries = Object.entries(picks) as [AbilityKey, number][];

	if (metadata?.ability?.length) {
		if (pickEntries.length === 0) throw new Error(`Feat requires ability picks: ${featName}`);
		const option = selectAbilityOption(metadata.ability, picks);
		for (const [key, value] of pickEntries) {
			if (character.baseStats[key] + value > option.max) {
				throw new Error(`${featName} cannot raise ${key} above ${option.max}`);
			}
		}
		feat.metadata = { ...metadata, appliedAbilityIncreases: { ...picks } };
		const baseStats = { ...character.baseStats };
		for (const [key, value] of pickEntries) baseStats[key] += value;
		return { ...character, baseStats, feats: { ...(character.feats ?? {}), [featName]: feat } };
	}

	if (pickEntries.length > 0) throw new Error(`Feat does not increase ability scores: ${featName}`);
	return { ...character, feats: { ...(character.feats ?? {}), [featName]: feat } };
}

export function removeFeat(character: Character, featName: string): Character {
	const feature = character.feats?.[featName];
	if (!feature) return character;

	const applied = getMetadata(feature)?.appliedAbilityIncreases;
	const baseStats = { ...character.baseStats };
	if (applied) {
		for (const [key, value] of Object.entries(applied) as [AbilityKey, number][]) {
			baseStats[key] -= value;
		}
	}
	const feats = { ...(character.feats ?? {}) };
	delete feats[featName];
	return { ...character, baseStats, feats };
}
