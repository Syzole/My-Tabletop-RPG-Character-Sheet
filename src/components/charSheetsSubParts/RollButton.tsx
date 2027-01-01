"use client";

import { useEffect, useRef, useState } from "react";
import type { RollMode } from "@/utils/dice";

const ROLL_MODES: { mode: RollMode; label: string }[] = [
	{ mode: "advantage", label: "Advantage" },
	{ mode: "normal", label: "Natural" },
	{ mode: "disadvantage", label: "Disadvantage" },
];

export default function RollButton({
	value,
	label,
	onRoll,
	className,
}: {
	value?: string | number | null;
	label: string;
	onRoll?: (mode: RollMode) => void;
	className?: string;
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
		return <span className={ className }>{ display }</span>;
	}

	return (
		<span ref={ wrapRef } className="relative inline-block">
			<button
				type="button"
				className={ `cursor-pointer transition-colors ${className ?? ""}` }
				aria-label={ `Roll ${ label }` }
				aria-haspopup="menu"
				aria-expanded={ menuOpen }
				title="Click to roll, right-click for advantage/disadvantage"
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
