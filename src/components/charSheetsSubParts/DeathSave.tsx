import React from "react";

function DeathSave(props: {
	label: React.ReactNode;
	value?: number;
	onChange: (name: string, value: number) => void;
	name: string;
	tone?: "success" | "failure";
}) {
	const count = Math.min(3, Math.max(0, props.value ?? 0));
	const activeClass = props.tone === "failure"
		? "border-error bg-error"
		: "border-success bg-success";

	return (
		<div className="flex items-center justify-between gap-3">
			<span className="text-xs font-semibold uppercase tracking-wide opacity-70">
				{ props.label }
			</span>
			<div className="flex items-center gap-1.5" role="group" aria-label={ String(props.label) }>
				{ [ 1, 2, 3 ].map((threshold) => {
					const active = count >= threshold;
					const next = count >= threshold ? threshold - 1 : threshold;
					return (
						<button
							key={ threshold }
							type="button"
							className={ `h-3.5 w-3.5 rounded-full border transition-colors ${active ? activeClass : "border-base-content/40 bg-transparent"}` }
							aria-label={ `${String(props.label)} ${threshold}` }
							aria-pressed={ active }
							onClick={ () => props.onChange(props.name, next) }
						/>
					);
				}) }
			</div>
		</div>
	);
}

export default DeathSave;
