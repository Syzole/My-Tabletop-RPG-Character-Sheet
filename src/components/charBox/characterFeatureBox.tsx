import useCharacterStore from "@/stores/CharacterStore";
import useFocusStore from "@/stores/FocusStore";
import { getAllFeatures } from "@/utils/feature";
import { getUnlockedFeaturesByLevel } from "@/utils/featureUnlocks";

export default function CharacterFeatureBox() {
  const { character } = useCharacterStore();
  const { setFocusItem } = useFocusStore();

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
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="text-[11px] uppercase tracking-wider opacity-60">
          <tr className="border-b border-base-300">
            <th className="w-1/4 px-3 py-2 font-semibold">Feature</th>
            <th className="px-3 py-2 font-semibold">Description</th>
          </tr>
        </thead>
        <tbody>
          { featureEntries.map(([ name, feature ]) => (
            <tr
              key={ name }
              className="cursor-pointer border-b border-base-200 transition-colors last:border-b-0 hover:bg-base-200/50"
              onClick={ () => setFocusItem(feature, name) }
            >
              <td className="px-3 py-2 align-top font-medium">{ name }</td>
              <td className="whitespace-pre-line px-3 py-2 align-top text-xs opacity-80">
                { feature.description }
              </td>
            </tr>
          )) }
        </tbody>
      </table>
    </div>
  );
}
