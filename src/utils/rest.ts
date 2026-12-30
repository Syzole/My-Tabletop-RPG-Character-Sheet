import type { Character } from "@/types/character";
import type { Feature } from "@/types/feature";
import type {
	CharacterSpellEntry,
	CharacterSpellcasting,
	LeveledSpellSlotPool,
} from "@/types/spellcasting";

type FreeCastReset = NonNullable<CharacterSpellEntry["freeCasts"]>["reset"];

function withSpellcasting(character: Character, spellcasting: CharacterSpellcasting): Character {
	return { ...character, spellcasting };
}

function resetSpellcasting(
	character: Character,
	shouldResetFreeCasts: (reset: FreeCastReset) => boolean,
	resetLeveledSlots: boolean,
): Character {
	const spellcasting = character.spellcasting;
	if (!spellcasting) return character;

	const spells: Record<string, CharacterSpellEntry> = {};
	for (const [ key, entry ] of Object.entries(spellcasting.spells)) {
		spells[ key ] =
			entry.freeCasts && shouldResetFreeCasts(entry.freeCasts.reset)
				? { ...entry, freeCasts: { ...entry.freeCasts, used: 0 } }
				: entry;
	}

	const leveledSlots: LeveledSpellSlotPool | undefined =
		resetLeveledSlots && spellcasting.leveledSlots
			? Object.fromEntries(
				Object.entries(spellcasting.leveledSlots).map(([ level, pool ]) => [
					Number(level),
					{ ...pool, used: 0 },
				]),
			)
			: spellcasting.leveledSlots;

	const pactSlots = spellcasting.pactSlots
		? { ...spellcasting.pactSlots, used: 0 }
		: undefined;

	return withSpellcasting(character, {
		...spellcasting,
		spells,
		leveledSlots,
		pactSlots,
	});
}

function resetFeature(
	feature: Feature,
	shouldResetCharges: (feature: Feature) => boolean,
): Feature {
	const resetCharges =
		shouldResetCharges(feature) &&
		feature.charges != null &&
		(feature.chargesUsed ?? 0) !== 0;
	const clearUsedThisTurn = feature.usedThisTurn === true;
	if (!resetCharges && !clearUsedThisTurn) return feature;
	return {
		...feature,
		...(resetCharges ? { chargesUsed: 0 } : {}),
		...(clearUsedThisTurn ? { usedThisTurn: false } : {}),
	};
}

function resetFeatureMap(
	map: Record<string, Feature> | undefined,
	shouldResetCharges: (feature: Feature) => boolean,
): Record<string, Feature> | undefined {
	if (!map) return map;
	let changed = false;
	const next: Record<string, Feature> = {};
	for (const [ key, feature ] of Object.entries(map)) {
		const reset = resetFeature(feature, shouldResetCharges);
		next[ key ] = reset;
		if (reset !== feature) changed = true;
	}
	return changed ? next : map;
}

function resetOwnedFeatures(
	character: Character,
	shouldResetCharges: (feature: Feature) => boolean,
): Character {
	let next = character;

	const raceFeatures = resetFeatureMap(
		character.race?.features,
		shouldResetCharges,
	);
	if (raceFeatures !== character.race?.features) {
		next = {
			...next,
			race: { ...next.race, features: raceFeatures ?? {} },
		};
	}

	const features = resetFeatureMap(character.features, shouldResetCharges);
	if (features !== character.features) {
		next = { ...next, features };
	}

	const backgroundFeatures = resetFeatureMap(
		character.backgroundFeatures,
		shouldResetCharges,
	);
	if (backgroundFeatures !== character.backgroundFeatures) {
		next = { ...next, backgroundFeatures };
	}

	const feats = resetFeatureMap(character.feats, shouldResetCharges);
	if (feats !== character.feats) {
		next = { ...next, feats };
	}

	if (character.equipment) {
		let equipment = character.equipment;
		for (const [ key, item ] of Object.entries(character.equipment)) {
			if (!item.grantsFeatures) continue;
			const grants = resetFeatureMap(item.grantsFeatures, shouldResetCharges);
			if (grants === item.grantsFeatures) continue;
			if (equipment === character.equipment) equipment = { ...equipment };
			equipment[ key ] = { ...item, grantsFeatures: grants };
		}
		if (equipment !== character.equipment) {
			next = { ...next, equipment };
		}
	}

	if (character.armor?.grantsFeatures) {
		const grants = resetFeatureMap(
			character.armor.grantsFeatures,
			shouldResetCharges,
		);
		if (grants !== character.armor.grantsFeatures) {
			next = {
				...next,
				armor: { ...character.armor, grantsFeatures: grants },
			};
		}
	}

	return next;
}

function recoverHitDice(
	hitDice: Record<string, { total: number; used: number }>,
): Record<string, { total: number; used: number }> {
	const next: Record<string, { total: number; used: number }> = {};
	for (const [ key, entry ] of Object.entries(hitDice)) {
		const recovery = Math.min(
			entry.used,
			Math.max(1, Math.floor(entry.total / 2)),
		);
		next[ key ] = recovery > 0 ? { ...entry, used: entry.used - recovery } : entry;
	}
	return next;
}

/** Short rest: refresh short-rest features and spell resources, clear usedThisTurn. */
export function takeShortRest(character: Character): Character {
	const featuresReset = resetOwnedFeatures(
		character,
		(feature) => feature.recharge === "Short",
	);
	const next = resetSpellcasting(
		featuresReset,
		(reset) => reset === "shortRest",
		false,
	);
	return next === character ? { ...character } : next;
}

/** Long rest: restore HP/hit dice, refresh long-rest resources and features. */
export function takeLongRest(character: Character): Character {
	let next: Character = {
		...character,
		deathSaves: { successes: 0, failures: 0, isStabilized: false },
	};
	if (character.hitPoints) {
		next = {
			...next,
			hitPoints: {
				...character.hitPoints,
				current: character.hitPoints.max,
				temporary: 0,
			},
		};
	}
	if (character.hitDice) {
		next = { ...next, hitDice: recoverHitDice(character.hitDice) };
	}
	next = resetOwnedFeatures(
		next,
		(feature) =>
			feature.recharge === "Short" ||
			feature.recharge === "Long" ||
			feature.recharge === "Dawn",
	);
	return resetSpellcasting(next, (reset) => reset !== "other", true);
}
