"use client";

import { useEffect, useRef, useState } from "react";
import type { Skill } from "@/types/skills";
import type { SavingThrowProficiencyLevel } from "@/types/savingThrows";
import type { RollMode } from "@/utils/dice";

type SkillProps = {
	className?: string;
	label: string;
	defaultValue?: string | number | null;
	hint?: string;
	targetSkill: Skill | SavingThrowProficiencyLevel;
	onRoll?: (mode: RollMode) => void;
}

const ROLL_MODES: { mode: RollMode; label: string }[] = [
	{ mode: "advantage", label: "Advantage" },
	{ mode: "normal", label: "Natural" },
	{ mode: "disadvantage", label: "Disadvantage" },
];

function ModifierValue({
	value,
	label,
	onRoll,
}: {
	value?: string | number | null;
	label: string;
	onRoll?: (mode: RollMode) => void;
}) {
	const [ menuOpen, setMenuOpen ] = useState(false);
	const wrapRef = useRef<HTMLSpanElement>(null);

	useEffect(() => {
		if (!menuOpen) return;
		const closeOutside = (event: PointerEvent) => {
			if (!wrapRef.current?.contains(event.target as Node)) setMenuOpen(false);
		};
		const closeOnEscape = (event: KeyboardEvent) => {
			if (event.key === "Escape") setMenuOpen(false);
		};
		document.addEventListener("pointerdown", closeOutside);
		document.addEventListener("keydown", closeOnEscape);
		return () => {
			document.removeEventListener("pointerdown", closeOutside);
			document.removeEventListener("keydown", closeOnEscape);
		};
	}, [ menuOpen ]);

	const display = value !== undefined && value !== null ? value : "";
	if (!onRoll) {
		return (
			<span className="min-w-9 rounded-md bg-base-300 px-2 py-0.5 text-center text-xs font-bold tabular-nums">
				{ display }
			</span>
		);
	}

	return (
		<span ref={ wrapRef } className="relative inline-block">
			<button
				type="button"
				className="min-w-9 cursor-pointer rounded-md bg-base-300 px-2 py-0.5 text-center text-xs font-bold tabular-nums transition-colors hover:bg-primary hover:text-primary-content"
				aria-label={ `Roll ${ label }` }
				aria-haspopup="menu"
				aria-expanded={ menuOpen }
				onClick={ () => {
					setMenuOpen(false);
					onRoll("normal");
				} }
				onContextMenu={ (event) => {
					event.preventDefault();
					setMenuOpen(true);
				} }
			>
				{ display }
			</button>
			{ menuOpen ? (
				<div
					role="menu"
					className="absolute top-full left-1/2 z-50 mt-1 min-w-28 -translate-x-1/2 rounded-lg border border-base-300 bg-base-100 p-1 shadow-lg"
				>
					{ ROLL_MODES.map(({ mode, label: modeLabel }) => (
						<button
							key={ mode }
							type="button"
							role="menuitem"
							className="block w-full cursor-pointer rounded px-2 py-1 text-left text-xs hover:bg-base-300"
							onClick={ () => {
								setMenuOpen(false);
								onRoll(mode);
							} }
						>
							{ modeLabel }
						</button>
					)) }
				</div>
			) : null }
		</span>
	);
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
			<ModifierValue value={ defaultValue } label={ label } onRoll={ onRoll } />
			<span className="flex-1 truncate">{ label }</span>
			{ hint ? <span className="text-xs opacity-50">{ hint }</span> : null }
		</div>
	);
}
