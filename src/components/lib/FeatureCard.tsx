"use client";

import { Feature } from "@/types/feature";
import useFocusStore from "@/stores/FocusStore";
import { useCharacterSession } from "@/components/CharacterSessionProvider";
import { getAllFeatures } from "@/utils/feature";
import { getUnlockedFeaturesByLevel } from "@/utils/featureUnlocks";
import { rollFeatureDamage } from "@/utils/rolls";
import { camelCaseToTitleCase } from "@/utils/text";

export default function FeatureCard() {
  const { focusKey } = useFocusStore();
  const { record, dispatchCommand, addRoll } = useCharacterSession();
  const character = record.character;

  // Resolve from the same merged map used by the feature list so race/class/
  // background/item features all open consistently in the focus card.
  const allFeatures = character ? getAllFeatures(character) : {};
  const unlockedFeatures = character
    ? getUnlockedFeaturesByLevel(allFeatures, character.level)
    : {};

  const feature: Feature | null = focusKey
    ? (unlockedFeatures[focusKey] ?? null)
    : null;

  if (!feature) return null;

  const chargesUsed = feature.chargesUsed ?? 0;
  const hasCharges = feature.charges != null && chargesUsed < feature.charges;

  return (
    <div className="w-auto h-auto bg-base-100 p-4 rounded-lg shadow-lg z-10">
      <h3 className="text-lg font-semibold">{focusKey ?? "Feature"}</h3>

      {feature.source && (
        <p className="text-sm text-base-content/70">
          <strong>Source:</strong> {feature.source}
        </p>
      )}

      <p className="text-sm text-base-content">
        <strong>Type:</strong> {camelCaseToTitleCase(feature.type)}
      </p>

      {feature.damage && (
        <p className="text-sm text-base-content">
          <strong>Damage:</strong> {feature.damage.diceCount}d{feature.damage.diceValue}
          {feature.damage.type ? ` ${feature.damage.type}` : ""}
        </p>
      )}

      {feature.selection && feature.selection.size > 0 && (
        <p className="text-sm text-base-content">
          <strong>Selection:</strong>{" "}
          {Array.from(feature.selection).map(camelCaseToTitleCase).join(", ")}
        </p>
      )}

      <p className="text-sm text-base-content mt-2 whitespace-pre-line">{feature.description}</p>

      {feature.damage && (
        <button
          type="button"
          className="btn btn-sm btn-outline mt-2"
          onClick={() => addRoll(rollFeatureDamage(feature))}
        >
          Roll Damage
        </button>
      )}

      {feature.name === "Sneak Attack" && focusKey && (
        <label className="mt-2 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="checkbox checkbox-sm"
            checked={ feature.usedThisTurn === true }
            onChange={(event) => {
              void dispatchCommand({
                type: "setFeatureUsedThisTurn",
                featureKey: focusKey,
                usedThisTurn: event.target.checked,
              }).catch(() => {});
            }}
          />
          Used this turn
        </label>
      )}

      {feature.charges != null && (
        <div className="mt-2">
          <div className="text-sm text-base-content mb-2">
            <strong>Charges:</strong> {chargesUsed} / {feature.charges}
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                if (!focusKey) return;
                void dispatchCommand({ type: "useFeatureCharge", featureKey: focusKey }).catch(() => {});
              }}
              disabled={!hasCharges}
            >
              Use
            </button>
            <button
              type="button"
              className="btn btn-accent"
              onClick={() => {
                if (!focusKey) return;
                void dispatchCommand({ type: "restoreFeatureCharge", featureKey: focusKey }).catch(() => {});
              }}
              disabled={chargesUsed === 0}
            >
              +
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                if (!focusKey) return;
                void dispatchCommand({ type: "rechargeFeature", featureKey: focusKey }).catch(() => {});
              }}
              disabled={hasCharges}
            >
              Recharge
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
