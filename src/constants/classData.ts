import {
	CLASS_FEATURE_MAP as PRIVATE_CLASS_FEATURE_MAP,
	SUBCLASS_FEATURE_MAP as PRIVATE_SUBCLASS_FEATURE_MAP,
} from "@/private-assets/data/classes";
import { CLASS_STARTING_INFO as PRIVATE_CLASS_STARTING_INFO } from "@/private-assets/data/classStartingInfo";
import type { ClassingStartingInfo } from "@/types/class";
import { featureType, rechargeType, type Feature, type FeatureScaling } from "@/types/feature";
import type { CharacterSpellcasting } from "@/types/spellcasting";
import type { Spell } from "@/types/spell";
import {
	createSorcererSpellcasting,
	sorcerer,
	sorcererPHBFeatures,
	sorcererPHBSubclasses,
	type SorcererSpellSelections,
} from "@/classes/sorcerer";
import {
	SORCERER_PHB_CANTRIPS,
	SORCERER_PHB_LEVEL_1_SPELLS,
} from "@/constants/spells";

export { DRACONIC_ANCESTORS } from "@/classes/sorcerer";

const CLASS_FEATURE_SCALING: Partial<Record<string, Record<string, FeatureScaling>>> = {
	Rogue: {
		"Sneak Attack": {
			levels: {
				1: { damage: { diceCount: 1, diceValue: 6 } },
				3: { damage: { diceCount: 2, diceValue: 6 } },
				5: { damage: { diceCount: 3, diceValue: 6 } },
				7: { damage: { diceCount: 4, diceValue: 6 } },
				9: { damage: { diceCount: 5, diceValue: 6 } },
				11: { damage: { diceCount: 6, diceValue: 6 } },
				13: { damage: { diceCount: 7, diceValue: 6 } },
				15: { damage: { diceCount: 8, diceValue: 6 } },
				17: { damage: { diceCount: 9, diceValue: 6 } },
				19: { damage: { diceCount: 10, diceValue: 6 } },
			},
		},
	},
};

type ClassFeatureOverride = Partial<Pick<Feature, "type" | "charges" | "recharge">>;

/** App-side corrections to generated catalog metadata. */
const CLASS_FEATURE_OVERRIDES: Partial<
	Record<string, Record<string, ClassFeatureOverride>>
> = {
	Rogue: {
		"Sneak Attack": { type: featureType.Other },
		"Stroke of Luck": { charges: 1, recharge: rechargeType.Short },
	},
};

function withFeatureOverrides(
	features: Record<string, Feature> | undefined,
	scalingByFeature: Record<string, FeatureScaling> | undefined,
	overridesByFeature: Record<string, ClassFeatureOverride> | undefined,
): Record<string, Feature> {
	if (!features) return {};
	if (!scalingByFeature && !overridesByFeature) return features;
	return Object.fromEntries(
		Object.entries(features).map(([key, feature]) => {
			const scaling = scalingByFeature?.[key];
			const override = overridesByFeature?.[key];
			if (!scaling && !override) return [key, feature];
			return [key, { ...feature, ...override, ...(scaling ? { scaling } : {}) }];
		}),
	);
}

/**
 * App-side class registry: private generated catalogs first, hand-authored
 * classes that are not converted yet on top. Everything that needs class data
 * (create page, createCharacter, feature pipeline) imports from here.
 */
export const CLASS_FEATURE_MAP: Partial<Record<string, Record<string, Feature>>> =
	Object.fromEntries(
		Object.entries({
			...PRIVATE_CLASS_FEATURE_MAP,
			[sorcerer.name]: sorcererPHBFeatures,
		}).map(([className, features]) => [
			className,
			withFeatureOverrides(
				features,
				CLASS_FEATURE_SCALING[className],
				CLASS_FEATURE_OVERRIDES[className],
			),
		]),
	);

export const SUBCLASS_FEATURE_MAP: Partial<
	Record<string, Partial<Record<string, Record<string, Feature>>>>
> = {
	...PRIVATE_SUBCLASS_FEATURE_MAP,
	[sorcerer.name]: sorcererPHBSubclasses,
};

export const CLASS_STARTING_INFO: Partial<Record<string, ClassingStartingInfo>> = {
	...PRIVATE_CLASS_STARTING_INFO,
	[sorcerer.name]: sorcerer.startingInfo,
};

/** Minimum class level at which subclasses become available. */
export const CLASS_SUBCLASS_LEVEL: Partial<Record<string, number>> = {
	Rogue: 3,
	[sorcerer.name]: sorcerer.subclassLevel,
};

export type ClassSpellPickOptions = {
	cantrips: Record<string, Spell>;
	leveled: Record<string, Spell>;
	cantripCount: number;
	leveledCount: number;
};

/** Level-1 starting spell choices by class. */
export const CLASS_SPELL_PICK_OPTIONS: Partial<Record<string, ClassSpellPickOptions>> = {
	[sorcerer.name]: {
		cantrips: SORCERER_PHB_CANTRIPS,
		leveled: SORCERER_PHB_LEVEL_1_SPELLS,
		cantripCount: 4,
		leveledCount: 2,
	},
};

/** Classes that start with spellcasting get their initial spells/slots here. */
type SpellcastingFactory = (
	level: number,
	selections?: SorcererSpellSelections,
) => CharacterSpellcasting;
export const STARTING_SPELLCASTING: Partial<Record<string, SpellcastingFactory>> = {
	[sorcerer.name]: createSorcererSpellcasting,
};
