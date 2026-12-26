import React from "react";

function StatRow(props: {
	classes?: string;
	defaultValue: string | number | readonly string[] | undefined;
	//onChange: (arg0: any, arg1: string) => void;
	name: string;
	label: React.ReactNode;
}) {
	let classes = "d-and-d-statrow";
	if (props.classes) {
		classes += " " + props.classes;
	}

	return (
		<div className={classes}>
			<div className="d-and-d-statrow-value">
				<input
					type="text"
					defaultValue={props.defaultValue ? props.defaultValue : ""}
					readOnly // Added the readOnly attribute
				/>
			</div>
			<div className="d-and-d-statrow-label text-8xl">
				<label>{props.label}</label>
			</div>
		</div>
	);
}

export default StatRow;
