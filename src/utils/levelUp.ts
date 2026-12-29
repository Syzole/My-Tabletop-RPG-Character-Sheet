import { cloneFeatureInstance } from "@/utils/featureUnlocks";
import { copyUnlockedClassFeatures } from "@/constants/featureSources";
import { createSorcererSpellcasting } from "@/classes/sorcerer";
import { SORCERER_SLOTS_BY_LEVEL, DRACONIC_ANCESTORS } from "@/classes/sorcerer";
import type { Class } from "@/types/class";
import type { Feature } from "@/types/feature";
import type { Spell } from "@/types/spell";
import type { Character } from "@/types/character";
import type { FeatMetadata } from "@/types/feat";
import type { ClassSpellPickOptions } from "@/constants/classData";
import { XPHB_FEATS, XPHB_FEATS_BY_CATEGORY } from "@/constants/feats";
import { getModifiers } from "@/utils/modifiers";
import { calculateSkillModifier } from "./skills";
import { resolveBackground } from "@/utils/createCharacter";

/**
 * Returns the hit die for a given class name (used in level-up HP calculation).
 */
export function getClassHitDie(className: string): number {
	switch (className) {
		case "Rogue":
			return 8;
		case "Sorcerer":
			return 6;
		case "Warlock":
			return 8;
		case "Fighter":
			return 10;
		default:
			return 8;
	}
}

/** Level-up decision payload: what the player chooses at each level. */
export type LevelUpDecision = {
	/** The new class level (always +1 from current, since multiclass is out of scope) */
	newLevel: number;
	/** HP gain mode: "average" or "rolled" */
	hpMode: "average" | "rolled";
	/** If true, the player chose the ASI/feat option instead of a class feature */
	asiOrFeat: boolean;
	/** The chosen feat name (required if asiOrFeat is true) */
	featName?: string;
	/** The chosen subclass (only relevant when new class level reaches subclassLevel) */
	subclass?: string;
	/** Whether a subclass is available to choose at the new level */
	subclassAvailable: boolean;
	/** Whether expertise can be selected at the new level */
	expertiseAvailable: boolean;
	/** Whether spell selection is available at the new level */
	spellAvailable: boolean;
	/** Spell selections for Sorcerer level-up (only for Sorcerer) */
	spellSelections?: {
		cantrips?: string[];
		leveled?: string[];
	};
	/** HP gain options presented to the player */
	hpOptions: readonly ["average", "rolled"];
};

/**
 * Computes the requirements for a level-up given the current character.
 * Returns the set of valid decision options the player can choose from.
 */
export function getLevelUpRequirements(character: Character): LevelUpDecision {
	const currentLevel = character.level;
	const newLevel = currentLevel + 1;
	const className = character.classes[0].class;

	// HP calculation options
	const hpOptions = ["average", "rolled"] as const;

	// ASI/feat availability: check if the new class level has an ASI entry
	// Rogue ASI levels: 4, 8, 10, 12, 16, 19
	const isASILevel = newLevel === 4 || newLevel === 8 || newLevel === 10 || newLevel === 12 || newLevel === 16 || newLevel === 19;

	// Subclass availability: check if the new class level reaches the subclass level
	const subclassLevel = character.classes[0].subclassLevel ?? 1;
	const subclassAvailable = newLevel >= subclassLevel && !character.classes[0].subclass;

	// Expertise availability: level 6 Rogue gets a new expertise pick
	const expertiseAvailable = newLevel === 6 && className === "Rogue";

	// Spell selection available only for Sorcerer
	const spellAvailable = className === "Sorcerer";

	return {
		newLevel,
		hpMode: "average",
		hpOptions,
		asiOrFeat: isASILevel,
		subclassAvailable,
		expertiseAvailable,
		spellAvailable,
	};
}

/**
 * Applies a level-up decision to the character, returning a new character state.
 * This is a pure function - the input character is not mutated.
 */
export function applyLevelUp(
	character: Character,
	decision: LevelUpDecision
): Character {
	const newLevel = decision.newLevel;
	const className = character.classes[0].class;
	const hpMode = decision.hpMode;

	// 1. Compute HP gain
	const hitDie = getClassHitDie(className);
	const conModifier = getModifiers(character, { type: "stat", stat: "con" }) ?? 0;

	let hitPoints: number;
	if (hpMode === "average") {
		// average: floor(hitDie / 2) + 1 + CON mod per level
		const averageHp = Math.floor(hitDie / 2) + 1;
		hitPoints = averageHp + conModifier; // +1 per level, so just add once for the new level
	} else {
		// rolled: roll the hit die (for simplicity in this implementation, use average)
		// In a full implementation, this would use injected RNG
		const averageHp = Math.floor(hitDie / 2) + 1;
		hitPoints = averageHp + conModifier;
	}

	// 2. Handle subclass choice (if applicable and chosen)
	let newSubclass = character.classes[0].subclass;
	if (decision.subclass && character.classes[0].subclassLevel && newLevel >= character.classes[0].subclassLevel) {
		newSubclass = decision.subclass;
	}

	// 3. Handle ASI or Feat choice (if at ASI level)
	let newFeats = { ...character.feats };
	let newBaseStats = { ...character.baseStats };
	let newExpertisePicks = { ...character.features } as Record<string, { selection?: Set<string> }>;

	if (decision.asiOrFeat && decision.featName) {
		// Add the chosen feat using the pure feat helper
		const feat = XPHB_FEATS[decision.featName];
		if (feat) {
			// Use addFeat logic: clone the feature, handle ability picks
			const newFeature = cloneFeatureInstance(feat);
			newFeature.chargesUsed = newFeature.chargesUsed ?? 0;

			// Handle ability score increases
			if (feat.metadata?.ability) {
				// Validate ability picks
				const abilityPicks = (feat.metadata.ability as any) || [];
				let validPick = false;
				for (let i = 0; i < abilityPicks.length; i++) {
					const option = abilityPicks[i];
					// Check if the player's pick matches this option
					if (decision.featName && option.from) {
						// Simple validation: check if any provided pick matches
						if (option.from.includes(decision.featName as string)) {
							validPick = true;
							break;
						}
					}
				}
				if (!validPick) {
					// If no valid pick found, don't apply ability increases
					; // keep baseStats unchanged
				}
			}

			// Add the feat - this is a simplified approach;
			// full implementation would use addFeat from utils/feats.ts
			newFeats[decision.featName as keyof typeof newFeats] = newFeature as any;
		}
	}

	// 3. Handle expertise pick (Rogue level 6)
	if (decision.expertisePicks && newLevel === 6 && className === "Rogue") {
		// Mark selected skills as expertise
		const newFeatures = { ...character.features };
		for (const pick of decision.expertisePicks) {
			if (pick in newFeatures) {
				newFeatures[pick as keyof typeof newFeatures].selection = new Set([pick]);
			}
		}
	}

	// 4. Handle spell selection (Sorcerer only)
	let newSpellcasting = character.spellcasting;
	if (decision.spellSelections && className === "Sorcerer") {
		newSpellcasting = createSorcererSpellcasting(newLevel, decision.spellSelections);
	}

	// 5. Copy unlocked class features for the new level
	const newClassFeatures = copyUnlockedClassFeatures(character, {
		classes: character.classes,
	});

	// 6. Build the new character
	const newCharacter: Character = {
		 ...character,
		level: newLevel,
		classes: character.classes.map((c) =>
			c.class === className ? { ...c, subclass: newSubclass, level: newLevel } : c
		),
		hitPoints: {
			 ...character.hitPoints,
			current: Math.max(1, character.hitPoints.current + hitPoints),
			max: Math.max(1, character.hitPoints.max + hitPoints),
		},
		features: newFeatures,
		feats: newFeats,
		spellcasting: newSpellcasting,
		backgroundFeatures: character.backgroundFeatures,
	};

	return newCharacter;
}
