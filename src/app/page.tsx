import Link from "next/link";

export default function Page() {
	return (
		<main className="mx-auto flex min-h-screen w-full max-w-lg flex-col justify-center gap-6 px-4 py-10 sm:px-6">
			<header>
				<h1 className="text-3xl font-bold tracking-tight">Character Sheet</h1>
				<p className="mt-2 opacity-70">
					Sign in is not wired yet. Continue with the local dev user to view your saved characters.
				</p>
			</header>
			<div className="card border border-base-300 bg-base-200/60">
				<div className="card-body gap-3">
					<h2 className="card-title text-lg">Dev User</h2>
					<p className="text-sm opacity-70">Saved characters live in this browser.</p>
					<Link href="/characters" className="btn btn-primary">
						Continue
					</Link>
				</div>
			</div>
		</main>
	);
}
