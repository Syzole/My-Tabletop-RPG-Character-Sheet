import React from "react";
import type { RollMode } from "@/utils/dice";
import RollButton from "./RollButton";

function StatBox2(props: {
	classes?: string;
	defaultValue: string | number | readonly string[] | undefined;
	//onChange: (arg0: any, arg1: string) => void;
	readonly hint?: React.ReactNode;
	name: string;
	labelTop?: React.ReactNode;
	label?: React.ReactNode;
	onRoll?: (mode: RollMode) => void;
}) {
	return (
		<div className={ `flex flex-col items-center justify-center rounded-xl border border-base-300 bg-base-100 px-4 py-3 text-center ${props.classes ?? ""}` }>
			{ props.labelTop != null ? (
				<span className="text-[11px] font-semibold uppercase tracking-wider opacity-60">
					{ props.labelTop }
				</span>
			) : null }
			<RollButton
				value={ props.defaultValue ? props.defaultValue : "0" }
				label={ String(props.label ?? props.name) }
				onRoll={ props.onRoll }
				className="rounded-md px-2 py-0.5 text-3xl font-bold tabular-nums hover:bg-primary/20 hover:text-primary"
			/>
			{ props.label != null ? (
				<span className="text-[11px] font-semibold uppercase tracking-wider opacity-60">
					{ props.label }
				</span>
			) : null }
		</div>
	);
}

export default StatBox2;
