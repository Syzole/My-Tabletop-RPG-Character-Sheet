"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import CharacterSessionProvider from "@/components/CharacterSessionProvider";
import DnDCharacterStatsSheet from "@/components/charSheets/newCharSheet";
import { getWebCharacterRepository } from "@/storage";
import type { CharacterRepository } from "@/storage/characterRepository";
import { DEV_USER_ID, type CharacterRecord } from "@/types/characterRecord";

export default function CharacterPage({
	params,
}: {
	params: Promise<{ id: string }>;
}) {
	const { id } = use(params);
	const [ state, setState ] = useState<{
		id: string | null;
		repository: CharacterRepository | null;
		record: CharacterRecord | null;
		loading: boolean;
		error: string | null;
	}>({ id: null, repository: null, record: null, loading: true, error: null });

	useEffect(() => {
		let cancelled = false;
		(async () => {
			try {
				const repository = getWebCharacterRepository();
				const record = await repository.get(DEV_USER_ID, id);
				if (cancelled) return;
				setState({ id, repository, record, loading: false, error: null });
			} catch (err) {
				if (cancelled) return;
				setState({
					id,
					repository: null,
					record: null,
					loading: false,
					error: err instanceof Error ? err.message : "Could not load character",
				});
			}
		})();
		return () => {
			cancelled = true;
		};
	}, [ id ]);

	return (
		<div>
			<div className="flex flex-wrap items-center gap-2 border-b border-base-300 bg-base-200 px-4 py-2">
				<Link href="/characters" className="btn btn-ghost btn-sm">
					Your Characters
				</Link>
			</div>
			{ state.id !== id || state.loading ? (
				<p className="p-6 opacity-70">Loading character...</p>
			) : state.error ? (
				<div className="p-6">
					<p role="alert" className="text-error">{ state.error }</p>
					<Link href="/characters" className="btn btn-sm mt-3">Back to characters</Link>
				</div>
			) : !state.record || !state.repository ? (
				<div className="p-6">
					<p>Character not found.</p>
					<Link href="/characters" className="btn btn-sm mt-3">Back to characters</Link>
				</div>
			) : (
				<CharacterSessionProvider
					record={ state.record }
					repository={ state.repository }
					actorId={ DEV_USER_ID }
				>
					<DnDCharacterStatsSheet />
				</CharacterSessionProvider>
			) }
		</div>
	);
}
