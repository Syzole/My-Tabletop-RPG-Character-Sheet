"use client";

import type { Skill } from "@/types/skills";
import type { SavingThrowProficiencyLevel } from "@/types/savingThrows";
import type { RollMode } from "@/utils/dice";
import RollButton from "./RollButton";

type SkillProps = {
	className?: string;
	label: string;
	defaultValue?: string | number | null;
	hint?: string;
	targetSkill: Skill | SavingThrowProficiencyLevel;
	onRoll?: (mode: RollMode) => void;
}

function ProficiencyDot({ level }: { level: "none" | "half" | "proficient" | "expertise" }) {
	const fill = level === "expertise"
		? "border-primary bg-primary ring-2 ring-base-100 ring-inset"
		: level === "proficient"
			? "border-primary bg-primary"
			: level === "half"
				? "border-primary bg-[linear-gradient(to_right,var(--color-primary)_50%,transparent_50%)]"
				: "border-base-content/40 bg-transparent";
	return <span className={ `inline-block h-2.5 w-2.5 shrink-0 rounded-full border ${fill}` } />;
}

export default function Skill({ className, label, defaultValue, hint, targetSkill, onRoll }: SkillProps) {
	const isSkill = (targetSkill as Skill).stat !== undefined;
	const proficiency = isSkill
		? (targetSkill as Skill).proficient === "expertise"
			? "expertise"
			: (targetSkill as Skill).proficient === "proficient"
				? "proficient"
				: (targetSkill as Skill).proficient === "halfProficient"
					? "half"
					: "none"
		: (targetSkill as SavingThrowProficiencyLevel) === "proficient"
			? "proficient"
			: "none";

	return (
		<div className={ `flex items-center gap-2 rounded-md px-2 py-1 text-sm transition-colors hover:bg-base-300/50 ${className ?? ""}` }>
			<ProficiencyDot level={ proficiency } />
			<RollButton
				value={ defaultValue }
				label={ label }
				onRoll={ onRoll }
				className="min-w-9 rounded-md bg-base-300 px-2 py-0.5 text-center text-xs font-bold tabular-nums hover:bg-primary hover:text-primary-content"
			/>
			<span className="flex-1 truncate">{ label }</span>
			{ hint ? <span className="text-xs opacity-50">{ hint }</span> : null }
		</div>
	);
}
