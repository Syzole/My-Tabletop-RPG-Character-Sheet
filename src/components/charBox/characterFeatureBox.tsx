import { useCharacterSession } from "@/components/CharacterSessionProvider";
import useFocusStore from "@/stores/FocusStore";
import { getAllFeatures } from "@/utils/feature";
import { getUnlockedFeaturesByLevel } from "@/utils/featureUnlocks";
import { camelCaseToTitleCase } from "@/utils/text";

export default function CharacterFeatureBox() {
  const { record } = useCharacterSession();
  const { setFocusItem } = useFocusStore();
  const character = record.character;

  if (!character) {
    return <div>No character selected.</div>;
  }

  const features = getUnlockedFeaturesByLevel(
    getAllFeatures(character),
    character.level,
  );

  const featureEntries = Object.entries(features);
  if (featureEntries.length === 0) {
    return <p className="text-sm opacity-60">No features available.</p>;
  }

  return (
    <ul className="divide-y divide-base-200">
      { featureEntries.map(([ name, feature ]) => (
        <li key={ name }>
          <button
            type="button"
            className="flex w-full flex-col gap-1 px-1 py-3 text-left transition-colors hover:bg-base-200/50 sm:flex-row sm:items-start sm:justify-between sm:gap-4"
            onClick={ () => setFocusItem(feature, name) }
          >
            <span className="flex flex-col">
              <span className="font-medium">{ name }</span>
              <span className="text-xs opacity-60">
                { feature.source ?? camelCaseToTitleCase(feature.type) }
              </span>
            </span>
            <span className="line-clamp-2 text-xs opacity-80 sm:max-w-[60%]">
              { feature.description }
            </span>
          </button>
        </li>
      )) }
    </ul>
  );
}
