import { copyUnlockedClassFeatures } from "@/constants/featureSources";
import {
	CLASS_FEATURE_MAP,
	CLASS_SUBCLASS_LEVEL,
	SUBCLASS_FEATURE_MAP,
} from "@/constants/classData";
import {
	SORCERER_PHB_CANTRIPS,
	SORCERER_PHB_LEVEL_1_SPELLS,
} from "@/constants/spells";
import { createSorcererSpellcasting, SORCERER_SLOTS_BY_LEVEL } from "@/classes/sorcerer";
import type { Character } from "@/types/character";
import type { CharacterSpellEntry } from "@/types/spellcasting";
import type { Feature } from "@/types/feature";
import type { LevelUpDecisions } from "@/types/levelUp";
import type { SkillName } from "@/types/skills";
import { getModifier } from "@/utils/stats";
import { addFeat } from "@/utils/feats";
import { getClassHitDie } from "@/utils/classRules";
import { applySpeciesSpells } from "@/utils/speciesSpells";


export type LevelUpRequirements = {
	nextLevel: number;
	newLevel: number;
	className: string;
	hitDie: number;
	subclassOptions: string[];
	requiresAsiOrFeat: boolean;
	expertiseRequired: boolean;
	expertiseCandidates: string[];
	upcomingFeatureNames: string[];
	spellPool?: {
		cantrips: typeof SORCERER_PHB_CANTRIPS;
		leveled: typeof SORCERER_PHB_LEVEL_1_SPELLS;
		currentCantrips: string[];
		currentLeveled: string[];
	};
	// Legacy single-class requirement fields.
	hpMode: "average";
	hpOptions: readonly ["average", "rolled"];
	asiOrFeat: boolean;
	subclassAvailable: boolean;
	expertiseAvailable: boolean;
	spellAvailable: boolean;
};

/** Legacy level-up payload (kept compatible with existing callers/tests). */
export type LevelUpDecision = {
	newLevel: number;
	hpMode: "average" | "rolled";
	asiOrFeat: boolean;
	featName?: string;
	abilityPicks?: Partial<Record<import("@/types/feat").AbilityKey, number>>;
	subclass?: string;
	subclassAvailable: boolean;
	expertiseAvailable: boolean;
	spellAvailable: boolean;
	expertisePicks?: string[];
	spellSelections?: {
		cantrips?: string[];
		leveled?: string[];
	};
	hpOptions: readonly ["average", "rolled"];
};

type AnyLevelUpDecision = LevelUpDecisions | LevelUpDecision;

function isDecisions(decision: AnyLevelUpDecision): decision is LevelUpDecisions {
	return typeof decision === "object" && decision !== null && "hp" in decision;
}

function primaryClass(character: Character) {
	const primary = character.classes?.[0];
	if (!primary) {
		throw new Error("Character has no class");
	}
	return primary;
}

function getNextLevel(character: Character): {
	primary: Character["classes"][number];
	className: string;
	oldLevel: number;
	nextLevel: number;
} {
	const primary = primaryClass(character);
	const className = primary.class;
	const oldLevel = primary.level;
	return { primary, className, oldLevel, nextLevel: oldLevel + 1 };
}

function newlyUnlockingFeatures(
	className: string,
	subclass: string | undefined,
	nextLevel: number,
): Record<string, Feature> {
	const catalog: Record<string, Feature> = {};
	Object.assign(catalog, CLASS_FEATURE_MAP[className] ?? {});
	if (subclass) {
		Object.assign(catalog, SUBCLASS_FEATURE_MAP[className]?.[subclass] ?? {});
	}
	return Object.fromEntries(
		Object.entries(catalog).filter(
			([, feature]) => feature.unlocksAtLevel === nextLevel,
		),
	);
}

function getExpertiseCandidates(character: Character): string[] {
	const already = new Set<string>();
	for (const feature of Object.values(character.features ?? {})) {
		if (feature.name !== "Expertise" || !feature.selection) continue;
		for (const pick of feature.selection) already.add(pick);
	}
	const candidates: string[] = [];
	for (const [skill, value] of Object.entries(character.skills ?? {})) {
		if (value?.proficient === "proficient" && !already.has(skill)) {
			candidates.push(skill);
		}
	}
	for (const tool of character.proficiencies?.tools ?? []) {
		if (!already.has(tool)) candidates.push(tool);
	}
	return candidates;
}

function subclassLevelFor(
	className: string,
	primary: Character["classes"][number],
): number {
	return primary.subclassLevel ?? CLASS_SUBCLASS_LEVEL[className] ?? 1;
}

export function getLevelUpRequirements(character: Character): LevelUpRequirements {
	const { primary, className, nextLevel } = getNextLevel(character);
	if (nextLevel > 20) {
		throw new Error("Character is already at maximum level");
	}
	const subclassLevel = subclassLevelFor(className, primary);
	const unlocking = newlyUnlockingFeatures(className, primary.subclass, nextLevel);
	const requiresAsiOrFeat = Object.values(unlocking).some(
		(feature) => feature.name === "Ability Score Improvement",
	);
	const expertiseRequired = Object.values(unlocking).some(
		(feature) => feature.name === "Expertise",
	);
	const subclassOptions =
		!primary.subclass && nextLevel >= subclassLevel
			? Object.keys(SUBCLASS_FEATURE_MAP[className] ?? {})
			: [];
	const isSorcerer = className === "Sorcerer";
	const currentCantrips: string[] = [];
	const currentLeveled: string[] = [];
	for (const [name, entry] of Object.entries(
		character.spellcasting?.spells ?? {},
	)) {
		if (entry.spell.level === 0) currentCantrips.push(name);
		else if (entry.spell.level === 1) currentLeveled.push(name);
	}
	return {
		nextLevel,
		newLevel: nextLevel,
		className,
		hitDie: getClassHitDie(className),
		subclassOptions,
		requiresAsiOrFeat,
		expertiseRequired,
		expertiseCandidates: expertiseRequired
			? getExpertiseCandidates(character)
			: [],
		upcomingFeatureNames: Object.keys(unlocking),
		spellPool: isSorcerer
			? {
					cantrips: SORCERER_PHB_CANTRIPS,
					leveled: SORCERER_PHB_LEVEL_1_SPELLS,
					currentCantrips,
					currentLeveled,
				}
			: undefined,
		// Legacy fields.
		hpMode: "average",
		hpOptions: ["average", "rolled"] as const,
		asiOrFeat: requiresAsiOrFeat,
		subclassAvailable: subclassOptions.length > 0,
		expertiseAvailable: expertiseRequired,
		spellAvailable: isSorcerer,
	};
}

function updateSpellcasting(
	character: Character,
	className: string,
	nextLevel: number,
	spells: LevelUpDecisions["spells"] | undefined,
): Character["spellcasting"] {
	if (className !== "Sorcerer") {
		if (spells !== undefined) {
			throw new Error("Only Sorcerer has level-up spell choices");
		}
		return character.spellcasting;
	}

	if (spells) {
		const names = [...spells.cantrips, ...spells.leveled];
		if (new Set(names).size !== names.length) {
			throw new Error("Spell selection contains duplicate spells");
		}
		for (const name of spells.cantrips) {
			if (!Object.prototype.hasOwnProperty.call(SORCERER_PHB_CANTRIPS, name)) {
				throw new Error(`Unknown Sorcerer cantrip: ${name}`);
			}
		}
		for (const name of spells.leveled) {
			if (
				!Object.prototype.hasOwnProperty.call(
					SORCERER_PHB_LEVEL_1_SPELLS,
					name,
				)
			) {
				throw new Error(`Unknown Sorcerer spell: ${name}`);
			}
		}
	}

	const existing = character.spellcasting;
	const generated = createSorcererSpellcasting(nextLevel, spells);
	const nextSpells: Record<string, CharacterSpellEntry> = {};
	if (spells) {
		for (const [name, entry] of Object.entries(generated.spells)) {
			nextSpells[name] = existing?.spells?.[name] ?? entry;
		}
	} else {
		Object.assign(nextSpells, existing?.spells ?? {});
	}

	const slots = SORCERER_SLOTS_BY_LEVEL[nextLevel] ?? [];
	const leveledSlots: NonNullable<typeof existing>["leveledSlots"] = {};
	slots.forEach((max, index) => {
		const slotLevel = index + 1;
		leveledSlots[slotLevel] = {
			used: existing?.leveledSlots?.[slotLevel]?.used ?? 0,
			max,
		};
	});
	return {
		...(existing ?? {}),
		spells: nextSpells,
		leveledSlots,
	};
}

export function applyLevelUp(
	character: Character,
	decision: AnyLevelUpDecision,
): Character {
	const { primary, className, oldLevel } = getNextLevel(character);
	const legacy = !isDecisions(decision);
	const nextLevel = legacy
		? decision.newLevel > oldLevel
			? decision.newLevel
			: oldLevel + 1
		: oldLevel + 1;
	if (nextLevel > 20) {
		throw new Error("Character is already at maximum level");
	}
	const requirements = getLevelUpRequirements(character);
	const subclassLevel = subclassLevelFor(className, primary);

	let newSubclass = primary.subclass;
	const requestedSubclass = decision.subclass;
	if (requestedSubclass !== undefined && requestedSubclass !== "") {
		const options = Object.keys(SUBCLASS_FEATURE_MAP[className] ?? {});
		if (options.length > 0 && !options.includes(requestedSubclass)) {
			throw new Error(`Unknown subclass for ${className}: ${requestedSubclass}`);
		}
		if (options.length === 0 && primary.subclass !== requestedSubclass) {
			throw new Error(`Unknown subclass for ${className}: ${requestedSubclass}`);
		}
		newSubclass = requestedSubclass;
	} else if (!primary.subclass && nextLevel >= subclassLevel) {
		const options = Object.keys(SUBCLASS_FEATURE_MAP[className] ?? {});
		if (options.length > 0) {
			throw new Error(`${className} requires a subclass choice at level ${nextLevel}`);
		}
	}

	const hitDie = getClassHitDie(className);
	const conMod = getModifier(character.baseStats.constitution);
	let hpGain: number;
	if (legacy) {
		hpGain =
			decision.hpMode === "rolled"
				? Math.floor(hitDie / 2) + 1 + conMod
				: Math.floor(hitDie / 2) + 1 + conMod;
	} else if (decision.hp.mode === "average") {
		hpGain = Math.floor(hitDie / 2) + 1 + conMod;
	} else {
		const roll = decision.hp.dieRoll;
		if (!Number.isInteger(roll) || roll < 1 || roll > hitDie) {
			throw new Error(`Hit die roll must be an integer between 1 and ${hitDie}`);
		}
		hpGain = roll + conMod;
	}
	hpGain = Math.max(1, hpGain);

	const oldHp = character.hitPoints ?? { current: 0, max: 0, temporary: 0 };
	const stopAtAsi = requirements.requiresAsiOrFeat;
	const asiDecision = legacy
		? decision.asiOrFeat && decision.featName
			? { featName: decision.featName, abilityPicks: decision.abilityPicks }
			: undefined
		: decision.asiOrFeat;
	if (stopAtAsi && !asiDecision) {
		throw new Error("Ability score improvement or feat is required at this level");
	}
	if (!stopAtAsi && asiDecision) {
		throw new Error("No ability score improvement is available at this level");
	}
	const expertisePicks = legacy
		? decision.expertisePicks
		: decision.expertise;
	if (requirements.expertiseRequired) {
		if (!Array.isArray(expertisePicks) || expertisePicks.length !== 2) {
			throw new Error("Exactly two expertise choices are required");
		}
		if (new Set(expertisePicks).size !== 2) {
			throw new Error("Expertise choices must be distinct");
		}
		for (const pick of expertisePicks) {
			if (!requirements.expertiseCandidates.includes(pick)) {
				throw new Error(`Invalid expertise choice: ${pick}`);
			}
		}
	} else if (expertisePicks?.length) {
		throw new Error("No expertise choice is available at this level");
	}

	const nextHp = {
		...oldHp,
		max: Math.max(1, oldHp.max + hpGain),
		current: Math.max(0, oldHp.current + hpGain),
	};
	const hitDiceKey = `d${hitDie}`;
	const oldHitDie = character.hitDice?.[hitDiceKey];
	const hitDice = {
		...(character.hitDice ?? {}),
		[hitDiceKey]: {
			total: (oldHitDie?.total ?? 0) + 1,
			used: oldHitDie?.used ?? 0,
		},
	};

	const updatedPrimary = {
		...primary,
		level: nextLevel,
		subclass: newSubclass,
	};
	const classes = character.classes.map((entry, index) =>
		index === 0 ? updatedPrimary : entry,
	);
	const copied = copyUnlockedClassFeatures(
		{ classes },
		character.features ?? {},
	);
	let next: Character = {
		...character,
		classes,
		level: classes.reduce((total, entry) => total + entry.level, 0),
		hitPoints: nextHp,
		hitDice,
		features: copied.features,
	};

	if (asiDecision) {
		next = addFeat(next, asiDecision.featName, asiDecision.abilityPicks);
	}

	if (requirements.expertiseRequired && expertisePicks) {
		const skillPicks = expertisePicks.filter(
			(pick): pick is SkillName =>
				Object.prototype.hasOwnProperty.call(next.skills, pick),
		);
		const skills = { ...next.skills };
		for (const skill of skillPicks) {
			skills[skill] = { ...skills[skill], proficient: "expertise" };
		}
		const features = { ...(next.features ?? {}) };
		const expertiseEntry = Object.entries(features).find(
			([, feature]) =>
				feature.name === "Expertise" && feature.unlocksAtLevel === nextLevel,
		);
		if (expertiseEntry) {
			const [key, feature] = expertiseEntry;
			features[key] = { ...feature, selection: new Set(expertisePicks) };
		}
		next = { ...next, skills, features };
	}

	const spellSelections = legacy
		? decision.spellSelections
			? {
					cantrips: decision.spellSelections.cantrips ?? [],
					leveled: decision.spellSelections.leveled ?? [],
				}
			: undefined
		: decision.spells;
	const spellcasting = applySpeciesSpells(
		updateSpellcasting(next, className, nextLevel, spellSelections),
		next.race,
		next.level,
	);
	if (spellcasting !== next.spellcasting) {
		next = { ...next, spellcasting };
	}

	return next;
}
