"use client";

import { useCharacterSession } from "@/components/CharacterSessionProvider";

export default function RollLog() {
	const { rollLog, clearRolls } = useCharacterSession();
	if (rollLog.length === 0) return null;

	return (
		<aside className="fixed bottom-4 right-4 z-50 flex max-h-[60vh] w-72 flex-col rounded-lg border border-base-300 bg-base-100 p-3 shadow-lg">
			<div className="mb-2 flex items-center justify-between gap-2">
				<h2 className="text-sm font-semibold">Rolls</h2>
				<button type="button" className="btn btn-xs btn-ghost" onClick={ clearRolls }>
					Clear
				</button>
			</div>
			<ul className="flex flex-col gap-2 overflow-y-auto">
				{ rollLog.map((entry) => {
					const { result } = entry;
					return (
						<li key={ entry.id } className="rounded border border-base-300 px-2 py-1 text-sm">
							<div className="flex items-center justify-between gap-2">
								<span className="font-medium">{ result.label }</span>
								<strong className="text-lg">{ result.total }</strong>
							</div>
							<div className="flex flex-wrap items-center gap-2 text-xs opacity-70">
								<span>[{ result.dice.join(", ") }]</span>
								<span>
									{ result.modifier >= 0 ? `+${ result.modifier }` : result.modifier }
								</span>
								{ result.flags.map((flag) => (
									<span key={ flag } className="badge badge-outline badge-xs">{ flag }</span>
								)) }
							</div>
						</li>
					);
				}) }
			</ul>
		</aside>
	);
}
