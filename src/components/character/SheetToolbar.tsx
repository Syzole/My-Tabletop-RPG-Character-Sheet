"use client";

import { useCharacterSession } from "@/components/CharacterSessionProvider";

export default function SheetToolbar({ onLevelUp }: { onLevelUp: () => void }) {
	const { isBusy, error, clearError, record } = useCharacterSession();
	const atMaxLevel = record.character.level >= 20;

	return (
		<div className="mb-3 flex flex-wrap items-center gap-2">
			<button
				type="button"
				className="btn btn-sm btn-primary"
				onClick={ onLevelUp }
				disabled={ atMaxLevel }
			>
				Level Up
			</button>
			{ isBusy && <span className="text-xs opacity-70">Saving...</span> }
			{ error && (
				<div role="alert" className="alert alert-error py-1 text-sm">
					<span>{ error }</span>
					<button type="button" className="btn btn-ghost btn-xs" onClick={ clearError }>
						Dismiss
					</button>
				</div>
			) }
		</div>
	);
}
