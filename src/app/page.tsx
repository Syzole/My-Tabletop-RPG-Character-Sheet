import Link from "next/link";
import { MOCK_CHARACTER_LIST } from "@/constants/mockCharacters";

export default function Page() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-8 px-4 py-10 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Character Sheet Mocks</h1>
          <p className="mt-2 opacity-70">
            Pick a prebuilt character to open its sheet, or switch between them on any mock page.
          </p>
        </div>
        <Link href="/create" className="btn btn-primary">
          Create a character
        </Link>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        {MOCK_CHARACTER_LIST.map((mock) => (
          <Link
            key={mock.slug}
            href={`/mock/${mock.slug}`}
            className="card border border-base-300 bg-base-200/60 transition-colors hover:border-primary hover:bg-base-200"
          >
            <div className="card-body gap-1 p-5">
              <h2 className="card-title text-lg">{mock.name}</h2>
              <p className="opacity-70">{mock.summary}</p>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}
