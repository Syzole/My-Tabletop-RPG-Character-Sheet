import { XPHB_FEATS } from "@/constants/feats";
import type { Character } from "@/types/character";
import type { AbilityKey, FeatAbilityOption, FeatMetadata } from "@/types/feat";
import type { Feature } from "@/types/feature";
import { cloneFeatureInstance } from "@/utils/featureUnlocks";
import { getModifier } from "@/utils/stats";

function getMetadata(feature: Feature): FeatMetadata | undefined {
	return feature.metadata as FeatMetadata | undefined;
}

function nextFeatKey(feats: Record<string, Feature>, featName: string): string {
	let key = featName;
	let suffix = 2;
	while (Object.prototype.hasOwnProperty.call(feats, key)) {
		key = `${featName} (${suffix})`;
		suffix += 1;
	}
	return key;
}

function adjustHitPointsForCon(
	hitPoints: Character["hitPoints"] | undefined,
	oldConstitution: number,
	newConstitution: number,
	level: number,
): Character["hitPoints"] | undefined {
	const delta =
		(getModifier(newConstitution) - getModifier(oldConstitution)) * level;
	if (!hitPoints || delta === 0) return hitPoints;
	const max = Math.max(1, hitPoints.max + delta);
	return {
		...hitPoints,
		max,
		current: Math.min(max, Math.max(0, hitPoints.current + delta)),
	};
}

export function toggleAbilityPick(
	option: FeatAbilityOption,
	picks: Partial<Record<AbilityKey, number>>,
	key: AbilityKey,
): Partial<Record<AbilityKey, number>> {
	const selected = option.from.filter((entry) => picks[ entry ] === option.amount);
	let next: AbilityKey[];
	if (selected.includes(key)) {
		next = selected.filter((entry) => entry !== key);
	} else if (selected.length < option.count) {
		next = [ ...selected, key ];
	} else {
		next = option.count === 1 ? [ key ] : selected;
	}
	const nextPicks: Partial<Record<AbilityKey, number>> = {};
	for (const entry of next) nextPicks[ entry ] = option.amount;
	return nextPicks;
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
	const catalogFeat = Object.prototype.hasOwnProperty.call(XPHB_FEATS, featName)
		? XPHB_FEATS[featName]
		: undefined;
	if (!catalogFeat) throw new Error(`Unknown feat: ${featName}`);

	const feat = cloneFeatureInstance(catalogFeat);
	const metadata = getMetadata(feat);
	const existingFeats = character.feats ?? {};
	const alreadyOwnedName = Object.values(existingFeats).some(
		(owned) => owned.name === featName,
	);
	if (
		metadata?.repeatable !== true &&
		(alreadyOwnedName ||
			Object.prototype.hasOwnProperty.call(existingFeats, featName))
	) {
		throw new Error(`Feat already owned: ${featName}`);
	}

	const picks = abilityPicks ?? {};
	const pickEntries = Object.entries(picks) as [AbilityKey, number][];
	const baseStats = { ...character.baseStats };
	let hitPoints: Character["hitPoints"] | undefined = character.hitPoints;

	if (metadata?.ability?.length) {
		if (pickEntries.length === 0) throw new Error(`Feat requires ability picks: ${featName}`);
		const option = selectAbilityOption(metadata.ability, picks);
		for (const [key, value] of pickEntries) {
			if (baseStats[key] + value > option.max) {
				throw new Error(`${featName} cannot raise ${key} above ${option.max}`);
			}
		}
		feat.metadata = { ...metadata, appliedAbilityIncreases: { ...picks } };
		for (const [key, value] of pickEntries) baseStats[key] += value;
		hitPoints = adjustHitPointsForCon(
			character.hitPoints,
			character.baseStats.constitution,
			baseStats.constitution,
			character.level,
		);
	} else if (pickEntries.length > 0) {
		throw new Error(`Feat does not increase ability scores: ${featName}`);
	}

	const feats = { ...existingFeats };
	feats[nextFeatKey(feats, featName)] = feat;
	const next: Character = { ...character, baseStats, feats };
	if (hitPoints !== undefined && hitPoints !== character.hitPoints) {
		next.hitPoints = hitPoints;
	}
	return next;
}

export function removeFeat(character: Character, featKey: string): Character {
	const existingFeats = character.feats ?? {};
	if (!Object.prototype.hasOwnProperty.call(existingFeats, featKey)) {
		return character;
	}
	const feature = existingFeats[featKey];

	const applied = getMetadata(feature)?.appliedAbilityIncreases;
	const baseStats = { ...character.baseStats };
	if (applied) {
		for (const [key, value] of Object.entries(applied) as [AbilityKey, number][]) {
			baseStats[key] -= value;
		}
	}
	const hitPoints: Character["hitPoints"] | undefined = applied
		? adjustHitPointsForCon(
				character.hitPoints,
				character.baseStats.constitution,
				baseStats.constitution,
				character.level,
			)
		: character.hitPoints;
	const feats = { ...existingFeats };
	delete feats[featKey];
	const next: Character = { ...character, baseStats, feats };
	if (hitPoints !== undefined && hitPoints !== character.hitPoints) {
		next.hitPoints = hitPoints;
	}
	return next;
}
