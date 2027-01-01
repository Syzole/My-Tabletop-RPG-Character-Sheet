import React from "react";
import { getModifier } from "@/utils/stats";
import type { RollMode } from "@/utils/dice";
import RollButton from "./RollButton";

function StatBox(props: {
	classes?: string;
	defaultValue: string | number | readonly string[] | undefined;
	label: React.ReactNode;
	readonly hint?: React.ReactNode;
	name: string;
	onRoll?: (mode: RollMode) => void;
}) {
	let modifier = "";
	if (props.defaultValue && !isNaN(Number(props.defaultValue))) {
		const modifierNum = getModifier(Number(props.defaultValue));
		modifier = modifierNum > 0 ? `+${modifierNum}` : String(modifierNum);
	}

	return (
		<div className={ `flex flex-col items-center rounded-xl border border-base-300 bg-base-100 px-3 py-3 text-center ${props.classes ?? ""}` }>
			<span className="text-[11px] font-semibold uppercase tracking-wider opacity-60">
				{ props.label }
			</span>
			<RollButton
				value={ modifier }
				label={ `${String(props.label)} check` }
				onRoll={ props.onRoll }
				className="mt-1 rounded-md px-2 py-0.5 text-2xl font-bold tabular-nums hover:bg-primary/20 hover:text-primary"
			/>
			<span className="mt-1 min-w-10 rounded-full border border-base-300 bg-base-300 px-3 py-0.5 text-xs font-semibold tabular-nums">
				{ props.defaultValue || "" }
			</span>
		</div>
	);
}

export default StatBox;
