import React from "react";

function StatRow(props: {
	classes?: string;
	defaultValue: string | number | readonly string[] | undefined;
	//onChange: (arg0: any, arg1: string) => void;
	name: string;
	label: React.ReactNode;
}) {
	return (
		<div className={ `flex items-center justify-between gap-3 rounded-lg border border-base-300 bg-base-100 px-3 py-2 ${props.classes ?? ""}` }>
			<span className="text-xs font-semibold uppercase tracking-wide opacity-70">
				{ props.label }
			</span>
			<span className="min-w-9 rounded-md bg-base-300 px-2 py-0.5 text-center text-sm font-bold tabular-nums">
				{ props.defaultValue ? props.defaultValue : "" }
			</span>
		</div>
	);
}

export default StatRow;
