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
	if (!onRoll) return <input type="text" value={ display } readOnly />;

	return (
		<span ref={ wrapRef } className="d-and-d-roll-wrap">
			<button
				type="button"
				className="d-and-d-skill-roll"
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
				<div role="menu" className="d-and-d-roll-menu">
					{ ROLL_MODES.map(({ mode, label: modeLabel }) => (
						<button
							key={ mode }
							type="button"
							role="menuitem"
							className="d-and-d-roll-menu-item"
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

export default function Skill({ className, label, defaultValue, hint, targetSkill, onRoll }: SkillProps) {
	let classes = "d-and-d-skill";
	if (className) {
		classes += " " + className;
	}

	//first check if targetSkill is skill or SavingThrowProficiencyLevel
	const isSkill = (targetSkill as Skill).stat !== undefined;
	if (isSkill) {
		const skill = targetSkill as Skill;
		return (
			<div className={ classes }>
				<div
					className={
						skill.proficient === "expertise"
							? "d-and-d-skill-circle expertise"
							: skill.proficient === "proficient"
								? "d-and-d-skill-circle active"
								: skill.proficient === "halfProficient"
									? "d-and-d-skill-circle half"
									: "d-and-d-skill-circle"
					}
				/>
				<ModifierValue value={ defaultValue } label={ label } onRoll={ onRoll } />
				<label>{ label }</label>
				{ hint ? <span className="d-and-d-skill-hint">{ hint }</span> : null }
			</div>
		);
	} else {
		const savingThrow = targetSkill as SavingThrowProficiencyLevel;
		return (
			<div className={ classes }>
				<div className={ savingThrow === "proficient" ? "d-and-d-skill-circle active" : "d-and-d-skill-circle" } />
				<ModifierValue value={ defaultValue } label={ label } onRoll={ onRoll } />
				<label>{ label }</label>
				{ hint ? <span className="d-and-d-skill-hint">{ hint }</span> : null }
			</div>
		);
	}
}
