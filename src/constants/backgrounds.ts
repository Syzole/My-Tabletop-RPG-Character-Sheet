import { phbBackgrounds } from "@/private-assets/data/backgrounds/generated/phb.backgrounds";
import type { Background } from "@/types/background";
import type { ChoiceItem } from "@/types/class";
import type { Item } from "@/types/item";

export const CUSTOM_BACKGROUND_KEY = "custom";

function backgroundKeyForLabel(label: string): string {
	const [ first, ...rest ] = label.split(/\s+/);
	return (
		first.toLowerCase() +
		rest.map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join("")
	);
}

const BACKGROUNDS_BY_KEY: Record<string, { label: string; background: Background }> =
	Object.fromEntries(
		Object.entries(phbBackgrounds).map(([ label, background ]) => [
			backgroundKeyForLabel(label),
			{ label, background },
		]),
	);

export const BACKGROUND_DEFINITIONS = Object.fromEntries(
	Object.entries(BACKGROUNDS_BY_KEY).map(([ key, value ]) => [
		key,
		{ label: value.label, background: value.background },
	]),
);

export type PredefinedBackgroundKey = string;
export type BackgroundSelectionKey = PredefinedBackgroundKey | typeof CUSTOM_BACKGROUND_KEY;

export const BACKGROUND_OPTIONS: ReadonlyArray<{
	readonly key: BackgroundSelectionKey;
	readonly label: string;
}> = [
	...Object.entries(BACKGROUNDS_BY_KEY).map(([ key, value ]) => ({
		key,
		label: value.label,
	})),
	{ key: CUSTOM_BACKGROUND_KEY, label: "Custom" },
];

export function getBackgroundLabel(key: BackgroundSelectionKey): string {
	if (key === CUSTOM_BACKGROUND_KEY) return "Custom";
	return BACKGROUNDS_BY_KEY[ key ]?.label ?? key;
}

export function getBackgroundStartingEquipment(key: BackgroundSelectionKey): Record<string, Item> {
	if (key === CUSTOM_BACKGROUND_KEY) return {};
	const definition = BACKGROUNDS_BY_KEY[ key ];
	if (!definition) return {};

	const equipment: Record<string, Item> = {};
	const automatic = definition.background.startingItems.automatic;
	for (const [ autoKey, choice ] of Object.entries(automatic)) {
		addChoiceEquipment(equipment, autoKey, choice);
	}
	return equipment;
}

function addChoiceEquipment(
	equipment: Record<string, Item>,
	autoKey: string,
	choice: ChoiceItem,
): void {
	choice.items.forEach((item, index) => {
		const baseKey = (choice.keys?.[ index ] ?? item.name ?? autoKey).replace(/\s+/g, "");
		let key = baseKey;
		let suffix = 2;
		while (equipment[ key ]) {
			key = `${baseKey}${suffix}`;
			suffix += 1;
		}
		equipment[ key ] = { ...item, name: item.name ?? autoKey };
	});
}
