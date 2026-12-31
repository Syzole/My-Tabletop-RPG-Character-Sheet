"use client";

import { ALIGNMENTS } from "@/constants/alignments";

export default function AlignmentGrid({
	value,
	onChange,
}: {
	value: string;
	onChange: (alignment: string) => void;
}) {
	return (
		<div>
			<div
				className="grid grid-cols-3 gap-1"
				role="group"
				aria-label="Alignment"
			>
				{ ALIGNMENTS.map((alignment) => {
					const selected = alignment === value;
					return (
						<button
							key={ alignment }
							type="button"
							className={ `btn btn-xs normal-case ${selected ? "btn-primary" : "btn-ghost"}` }
							aria-pressed={ selected }
							onClick={ () => onChange(alignment) }
						>
							{ alignment }
						</button>
					);
				}) }
			</div>
		</div>
	);
}
