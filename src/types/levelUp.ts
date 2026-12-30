import type { AbilityKey } from "@/types/feat";

export interface LevelUpDecisions {
	hp: { mode: "average" } | { mode: "rolled"; dieRoll: number };
	subclass?: string;
	asiOrFeat?: {
		featName: string;
		abilityPicks?: Partial<Record<AbilityKey, number>>;
	};
	expertise?: string[];
	spells?: { cantrips: string[]; leveled: string[] };
}
