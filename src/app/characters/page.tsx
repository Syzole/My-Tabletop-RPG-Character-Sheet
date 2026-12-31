"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DEV_USER_ID, type CharacterSummary } from "@/types/characterRecord";
import { getWebCharacterRepository } from "@/storage";
import { MOCK_CHARACTER_LIST } from "@/constants/mockCharacters";

function formatDate(value: string): string {
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

export default function CharactersPage() {
	const [ summaries, setSummaries ] = useState<CharacterSummary[]>([]);
	const [ loading, setLoading ] = useState(true);
	const [ error, setError ] = useState<string | null>(null);
	const [ reloadKey, setReloadKey ] = useState(0);

	useEffect(() => {
		let cancelled = false;
		getWebCharacterRepository()
			.listForUser(DEV_USER_ID)
			.then((list) => {
				if (cancelled) return;
				setSummaries(list);
				setError(null);
				setLoading(false);
			})
			.catch((err) => {
				if (cancelled) return;
				setError(err instanceof Error ? err.message : "Could not load characters");
				setLoading(false);
			});
		return () => {
			cancelled = true;
		};
	}, [ reloadKey ]);

	async function handleDelete(id: string, name: string) {
		if (!confirm(`Delete ${name || "this character"}?`)) return;
		setLoading(true);
		try {
			await getWebCharacterRepository().delete(DEV_USER_ID, id);
			setReloadKey((prev) => prev + 1);
		} catch (err) {
			setLoading(false);
			setError(err instanceof Error ? err.message : "Could not delete character");
		}
	}

	return (
		<main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-8 px-4 py-10 sm:px-6">
			<header className="flex flex-wrap items-end justify-between gap-4">
				<div>
					<h1 className="text-3xl font-bold tracking-tight">Your Characters</h1>
					<p className="mt-2 opacity-70">Continue an existing character or create a new one.</p>
				</div>
				<div className="flex gap-2">
					<Link href="/" className="btn btn-ghost">Home</Link>
					<Link href="/create" className="btn btn-primary">Create a character</Link>
				</div>
			</header>

			{ error && (
				<div role="alert" className="alert alert-error">
					<span>{ error }</span>
				</div>
			) }

			<section>
				<h2 className="mb-3 text-lg font-semibold">Saved Characters</h2>
				{ loading ? (
					<p className="opacity-70">Loading characters...</p>
				) : summaries.length === 0 ? (
					<p className="opacity-70">No saved characters yet. Create one to get started.</p>
				) : (
					<div className="grid gap-4 sm:grid-cols-2">
						{ summaries.map((summary) => (
							<div
								key={ summary.id }
								className="card border border-base-300 bg-base-200/60"
							>
								<div className="card-body gap-2 p-5">
									<Link
										href={ `/character/${ summary.id }` }
										className="card-title text-lg link-hover"
									>
										{ summary.name || "Unnamed Character" }
									</Link>
									<p className="text-sm opacity-70">
										{ summary.className || "Unknown class" }
										{ summary.subclass ? ` (${ summary.subclass })` : "" } · Level { summary.level }
									</p>
									<p className="text-xs opacity-60">
										Updated { formatDate(summary.updatedAt) }
									</p>
									<div className="mt-2 flex gap-2">
										<Link href={ `/character/${ summary.id }` } className="btn btn-sm btn-primary">
											Open
										</Link>
										<button
											type="button"
											className="btn btn-sm btn-error btn-outline"
											onClick={ () => void handleDelete(summary.id, summary.name) }
										>
											Delete
										</button>
									</div>
								</div>
							</div>
						)) }
					</div>
				) }
			</section>

			<section>
				<h2 className="mb-3 text-lg font-semibold">Demo Characters</h2>
				<div className="grid gap-4 sm:grid-cols-2">
					{ MOCK_CHARACTER_LIST.map((mock) => (
						<Link
							key={ mock.slug }
							href={ `/mock/${ mock.slug }` }
							className="card border border-base-300 bg-base-200/60 transition-colors hover:border-primary hover:bg-base-200"
						>
							<div className="card-body gap-1 p-5">
								<h3 className="card-title text-lg">{ mock.name }</h3>
								<p className="opacity-70">{ mock.summary }</p>
							</div>
						</Link>
					)) }
				</div>
			</section>
		</main>
	);
}
