"use client";

import Link from "next/link";
import { notFound, useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";
import CharacterSessionProvider from "@/components/CharacterSessionProvider";
import DnDCharacterStatsSheet from "@/components/charSheets/newCharSheet";
import { MemoryCharacterRepository } from "@/storage/memoryCharacterRepository";
import { DEV_USER_ID, type CharacterRecord } from "@/types/characterRecord";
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
  const [ session, setSession ] = useState<{
    repository: MemoryCharacterRepository;
    record: CharacterRecord;
  } | null>(null);

  useEffect(() => {
    if (!mock) return;
    let cancelled = false;
    const repository = new MemoryCharacterRepository();
    repository
      .create(DEV_USER_ID, structuredClone(mock.character))
      .then((record) => {
        if (!cancelled) setSession({ repository, record });
      })
      .catch(() => {
        if (!cancelled) setSession(null);
      });
    return () => {
      cancelled = true;
    };
  }, [ slug, mock ]);

  if (!mock) notFound();

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 border-b border-base-300 bg-base-200 px-4 py-2">
        <Link href="/characters" className="btn btn-ghost btn-sm">
          All characters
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
      { session ? (
        <CharacterSessionProvider
          key={slug}
          record={session.record}
          repository={session.repository}
          actorId={DEV_USER_ID}
        >
          <DnDCharacterStatsSheet />
        </CharacterSessionProvider>
      ) : (
        <p className="p-6 opacity-70">Loading demo character...</p>
      )}
    </div>
  );
}
