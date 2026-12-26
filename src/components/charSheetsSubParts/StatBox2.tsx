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
	let classes = "d-and-d-statbox type2";
	if (props.classes) {
		classes += " " + props.classes;
	}

	return (
		<div>
			<div className={ classes }>
				<div className="d-and-d-statbox-modifier">
					<input
						type="text"
						value={ props.defaultValue ? props.defaultValue : "0" }
						readOnly
					/>
				</div>
				{ props.labelTop != null ? (
					<div>
						<label className="label-top">{ props.labelTop }</label>
					</div>
				) : null }
				{ props.label != null ? (
					<div>
						<label>{ props.label }</label>
					</div>
				) : null }
			</div>
		</div>
	);
}

export default StatBox2;