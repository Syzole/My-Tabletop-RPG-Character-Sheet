import type { AbilityKey } from "@/types/feat";
import type { Item } from "@/types/item";
import type { LevelUpDecisions } from "@/types/levelUp";

export type CurrencyKey = "copper" | "silver" | "gold" | "platinum" | "electrum";
export type TextFieldKey = "personalityTraits" | "ideals" | "bonds" | "flaws";

export type CharacterCommand =
	| {
			type: "setProfile";
			name?: string;
			playerName?: string;
			alignment?: string;
			experiencePoints?: number;
	  }
	| {
			type: "setHitPoints";
			current?: number;
			max?: number;
			temporary?: number;
	  }
	| { type: "damage"; amount: number }
	| { type: "heal"; amount: number }
	| { type: "setHitDice"; diceType: string; total?: number; used?: number }
	| {
			type: "setDeathSaves";
			successes?: number;
			failures?: number;
			isStabilized?: boolean;
	  }
	| { type: "setCurrency"; currency: Partial<Record<CurrencyKey, number>> }
	| { type: "setTextField"; field: TextFieldKey; value: string[] }
	| { type: "setNotes"; notes: string }
	| { type: "addItem"; name: string; item: Item }
	| { type: "updateItemQuantity"; key: string; quantity: number }
	| { type: "removeItem"; key: string }
	| { type: "setItemEquipped"; key: string; equipped: boolean }
	| {
			type: "addFeat";
			featName: string;
			abilityPicks?: Partial<Record<AbilityKey, number>>;
	  }
	| { type: "removeFeat"; featKey: string }
	| { type: "useFeatureCharge"; featureKey: string }
	| { type: "restoreFeatureCharge"; featureKey: string }
	| { type: "rechargeFeature"; featureKey: string }
	| { type: "setFeatureUsedThisTurn"; featureKey: string; usedThisTurn: boolean }
	| {
			type: "castSpell";
			method: "slots" | "pact" | "free";
			spellName: string;
			castLevel: number;
	  }
	| { type: "restoreSpellSlot"; slotLevel: number }
	| { type: "restorePactSpellSlot" }
	| { type: "shortRest" }
	| { type: "longRest" }
	| { type: "levelUp"; decisions: LevelUpDecisions };
