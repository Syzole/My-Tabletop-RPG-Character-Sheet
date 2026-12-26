import type { Feature, FeatureScalingLevel } from "@/types/feature";

/** Applies the highest unlocked scaling tier for the granting class level. */
export function resolveFeatureScaling(feature: Feature, classLevel: number): Feature {
	const scaling = feature.scaling;
	if (!scaling) return feature;

	let selected: FeatureScalingLevel | undefined;
	for (const [threshold, value] of Object.entries(scaling.levels)) {
		if (Number(threshold) > classLevel) break;
		selected = value;
	}
	if (!selected) return feature;

	const resolved: Feature = { ...feature };
	if (selected.damage) {
		resolved.damage = {
			type: feature.damage?.type,
			...selected.damage,
		};
	}
	if (selected.charges !== undefined) resolved.charges = selected.charges;
	return resolved;
}
