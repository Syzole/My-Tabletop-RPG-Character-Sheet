"use client";

import Link from "next/link";
import { notFound, useRouter } from "next/navigation";
import { use } from "react";
import DnDCharacterStatsSheet from "@/components/charSheets/newCharSheet";
import {
  MOCK_CHARACTER_LIST,
  MOCK_CHARACTERS,
} from "@/constants/mockCharacters";

export default function MockCharacterPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const router = useRouter();
  const mock = MOCK_CHARACTERS[slug];

  if (!mock) notFound();

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 border-b border-base-300 bg-base-200 px-4 py-2">
        <Link href="/" className="btn btn-ghost btn-sm">
          All mocks
        </Link>
        <label className="flex items-center gap-2 text-sm">
          <span className="opacity-70">Switch mock</span>
          <select
            aria-label="Switch mock character"
            className="select select-bordered select-sm"
            value={slug}
            onChange={(event) => router.push(`/mock/${event.target.value}`)}
          >
            {MOCK_CHARACTER_LIST.map((entry) => (
              <option key={entry.slug} value={entry.slug}>
                {entry.name} — {entry.summary}
              </option>
            ))}
          </select>
        </label>
        <span className="ml-auto hidden text-xs opacity-70 sm:block">{mock.summary}</span>
      </div>
      <DnDCharacterStatsSheet key={slug} characterProp={mock.character} />
    </div>
  );
}
