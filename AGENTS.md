<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project
- Next.js (App Router) + React + TypeScript + Zustand + Tailwind/DaisyUI D&D 5e character-sheet app. No backend/persistence; character state is in-memory and lost on refresh.
- Commands: `npm run dev`, `npm run build`, `npm run start`, `npm run lint`, `npm test` (Vitest run), `npm run test:watch`. `npm run sync` runs `git pull origin main && git submodule update --remote --merge && cd src/private-assets && git checkout main`.
- `src/private-assets` is a git submodule with a private remote (`.gitmodules`); it may be unavailable. Do not move app logic into it and do not hand-edit generated data there. `.gitignore` also ignores local `src/mocks`, `src/scripts`, `src/data` scratch paths; shared data/mocks/scripts live under `src/private-assets`.

## Architecture (see `docs/DESIGN.md` for map + TODO mapping)
- Entrypoints: `src/app/page.tsx` (sheet; loads mock Rogue only when store is empty—keep that guard) and `src/app/create/page.tsx` (builds via `src/utils/createCharacter.ts`, stores, redirects to `/`).
- State: `src/stores/CharacterStore.ts` (`character`, `setCharacter`, `updateCharacterField`, `levelUpCharacter`); `src/stores/FocusStore.ts` for side-panel focus.
- Boundaries: `src/types/*` shapes (`character.ts` root). `src/utils/*` pure rule math. `src/constants/*` tables/pipeline. `src/components/*` UI. `src/private-assets/*` submodule holds species/class/background data, mocks, and converter/smoke scripts.
- Feature pipeline is centralized in `src/constants/featureSources.ts` (`FEATURE_SOURCE_DEFINITIONS` order matters; later wins). Read: `getAllFeatures()` = merge + `dedupeFeatureUpgrades()`, then level-filter before use. Write mutated features via `updateFeatureInSources()` (walks sources backward). Catalog entries are read-only; mutate cloned copies on the character. New source = add definition + `Character` field.

## Working rules
- Edit character state via store actions/`updateCharacterField`; do not mutate `character` directly. Prefer passing `Character` into utils (`src/utils/spell.ts` has store-reading helpers like `calculateSpellAttackBonus`/`calculateSpellSaveDC`; new code should take `character`).
- `castSpell` / restore helpers in `src/utils/spell.ts` mutate `spellcasting` in place before saving; copy before editing if you touch them.
- `@/*` resolves to `src/*` (`tsconfig.json`). `next.config.ts` enables `reactCompiler: true`.
- `docs/DESIGN.md` and `docs/TODO.md` carry verified repo context/backlog; update `docs/DESIGN.md` when architecture changes.

## Verification
- `npm test` runs the Vitest unit tests (`test/**/*.test.ts` at repo root; `@/*` alias configured in `vitest.config.mts`, shared fixtures in `test/fixtures.ts`). `npm run lint` currently fails on existing repo-wide issues; `npx tsc --noEmit` currently reports errors only in `src/private-assets/scripts/*` (not app code).
- For rule/math changes, add or update unit tests under `test/*.test.ts` and run `npm test`. Smoke scripts in `src/private-assets/scripts/` still exist for private-assets checks: `npx tsx --tsconfig tsconfig.json src/private-assets/scripts/smokeFeatureUnlocks.ts` / `smokeSpecies.ts` (some are stale).
