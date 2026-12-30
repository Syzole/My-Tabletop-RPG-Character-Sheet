import { Feature } from "@/types/feature";
import useCharacterStore from "@/stores/CharacterStore";
import { Character } from "@/types/character";
import {
  mergeFeaturesFromAllSources,
  updateFeatureInSources,
} from "@/constants/featureSources";
import { dedupeFeatureUpgrades } from "@/utils/featureUpgrades";
import { resolveFeatureScaling } from "@/utils/featureScaling";

function saveFeature(feature: Feature) {
  const { character, setCharacter } = useCharacterStore.getState();
  if (!character) return;
  setCharacter(updateFeatureInSources(character, feature));
}

export function consumeCharge(feature: Feature) {
  if (!feature || feature.charges == null || feature.chargesUsed == null)
    return;

  const updatedFeature = { ...feature, chargesUsed: feature.chargesUsed + 1 };

  saveFeature(updatedFeature);
}

export function incrementCharge(feature: Feature) {
  if (!feature || feature.charges == null || feature.chargesUsed == null)
    return;

  const updatedFeature = { ...feature, chargesUsed: feature.chargesUsed - 1 };

  //check that it is not less than 0
  if (updatedFeature.chargesUsed < 0) {
    updatedFeature.chargesUsed = 0;
  }

  saveFeature(updatedFeature);
}

export function recharge(feature: Feature) {
  if (!feature || feature.charges == null || feature.chargesUsed == null)
    return;

  const updatedFeature = { ...feature, chargesUsed: 0 };

  saveFeature(updatedFeature);
}

//just is wrapper for dedupe and merge
export function getAllFeatures(character: Character): Record<string, Feature> {
  const features = dedupeFeatureUpgrades(mergeFeaturesFromAllSources(character));
  // Single-class only for now; multiclass should scale class features by their class level.
  return Object.fromEntries(
    Object.entries(features).map(([key, feature]) => [
      key,
      resolveFeatureScaling(feature, character.level),
    ]),
  );
}

export type FeatureErrorCode =
  | "FEATURE_NOT_FOUND"
  | "FEATURE_HAS_NO_CHARGES"
  | "FEATURE_CHARGES_EXHAUSTED";

export class FeatureError extends Error {
  code: FeatureErrorCode;

  constructor(code: FeatureErrorCode, message: string) {
    super(message);
    this.name = "FeatureError";
    this.code = code;
  }
}

/** Matches updateFeatureInSources write order: feats, items, background, class, race. */
function findOwnedFeature(
  character: Character,
  featureKey: string,
): Feature | undefined {
  const feat = character.feats?.[featureKey];
  if (feat) return feat;
  for (const item of Object.values(character.equipment ?? {})) {
    const granted = item.grantsFeatures?.[featureKey];
    if (granted) return granted;
  }
  const armorGranted = character.armor?.grantsFeatures?.[featureKey];
  if (armorGranted) return armorGranted;
  const background = character.backgroundFeatures?.[featureKey];
  if (background) return background;
  const classFeature = character.features?.[featureKey];
  if (classFeature) return classFeature;
  return character.race.features?.[featureKey];
}

export function updateOwnedFeature(
  character: Character,
  featureKey: string,
  updater: (feature: Feature) => Feature,
): Character {
  const current = findOwnedFeature(character, featureKey);
  if (!current) {
    throw new FeatureError(
      "FEATURE_NOT_FOUND",
      `Feature not found: ${featureKey}`,
    );
  }
  const nextFeature = updater(structuredClone(current));
  return updateFeatureInSources(character, nextFeature, featureKey);
}

export function useFeatureCharge(
  character: Character,
  featureKey: string,
): Character {
  return updateOwnedFeature(character, featureKey, (feature) => {
    if (feature.charges == null || feature.charges <= 0) {
      throw new FeatureError(
        "FEATURE_HAS_NO_CHARGES",
        `Feature has no charges: ${featureKey}`,
      );
    }
    const used = feature.chargesUsed ?? 0;
    if (used >= feature.charges) {
      throw new FeatureError(
        "FEATURE_CHARGES_EXHAUSTED",
        `Feature has no charges left: ${featureKey}`,
      );
    }
    return { ...feature, chargesUsed: used + 1 };
  });
}

export function restoreFeatureCharge(
  character: Character,
  featureKey: string,
): Character {
  return updateOwnedFeature(character, featureKey, (feature) => ({
    ...feature,
    chargesUsed: Math.max(0, (feature.chargesUsed ?? 0) - 1),
  }));
}

export function rechargeFeature(
  character: Character,
  featureKey: string,
): Character {
  return updateOwnedFeature(character, featureKey, (feature) => ({
    ...feature,
    chargesUsed: 0,
  }));
}

export function setFeatureUsedThisTurn(
  character: Character,
  featureKey: string,
  usedThisTurn: boolean,
): Character {
  return updateOwnedFeature(character, featureKey, (feature) => ({
    ...feature,
    usedThisTurn,
  }));
}
