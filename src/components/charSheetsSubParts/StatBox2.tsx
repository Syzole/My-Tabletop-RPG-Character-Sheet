import React from "react";

function StatBox2(props: {
	classes?: string;
	defaultValue: string | number | readonly string[] | undefined;
	//onChange: (arg0: any, arg1: string) => void;
	readonly hint?: React.ReactNode;
	name: string;
	labelTop?: React.ReactNode;
	label?: React.ReactNode;
}) {
	return (
		<div className={ `flex flex-col items-center justify-center rounded-xl border border-base-300 bg-base-100 px-4 py-3 text-center ${props.classes ?? ""}` }>
			{ props.labelTop != null ? (
				<span className="text-[11px] font-semibold uppercase tracking-wider opacity-60">
					{ props.labelTop }
				</span>
			) : null }
			<span className="text-3xl font-bold tabular-nums">
				{ props.defaultValue ? props.defaultValue : "0" }
			</span>
			{ props.label != null ? (
				<span className="text-[11px] font-semibold uppercase tracking-wider opacity-60">
					{ props.label }
				</span>
			) : null }
		</div>
	);
}

export default StatBox2;
