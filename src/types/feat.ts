export type AbilityKey = "strength" | "dexterity" | "constitution" | "intelligence" | "wisdom" | "charisma";

export type FeatCategory = "Origin" | "General" | "Fighting Style" | "Epic Boon";

export type FeatAbilityOption = {
	from: AbilityKey[];
	amount: number;
	count: number;
	max: number;
};

export type FeatMetadata = {
	category: FeatCategory;
	prerequisite?: unknown[];
	repeatable?: boolean;
	ability?: FeatAbilityOption[];
	appliedAbilityIncreases?: Partial<Record<AbilityKey, number>>;
};
