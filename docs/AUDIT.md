# Repository Audit: My-Tabletop-RPG-Character-Sheet

## What this repo does

A D&D 5e digital character sheet built with Next.js App Router + React + TypeScript + Zustand + Tailwind/DaisyUI. **No backend or persistence** — character state lives in a Zustand store and is lost on page refresh. Rule math lives in `src/utils`, data catalogs live in `src/private-assets` (a git submodule), and UI components only read the store and call those helpers.

**Entrypoints**: `src/app/page.tsx` (sheet; loads mock Rogue only when store is empty) and `src/app/create/page.tsx` (builds via `src/utils/createCharacter.ts`, stores, redirects to `/`).
**State**: `src/stores/CharacterStore.ts` (`character`, `setCharacter`, `updateCharacterField`, `levelUpCharacter`); `src/stores/FocusStore.ts` for side-panel focus.
**Boundaries**: `src/types/*` shapes (`character.ts` root). `src/utils/*` pure rule math. `src/constants/*` tables/pipeline. `src/components/*` UI. `src/private-assets/*` submodule holds species/class/background data, mocks, and converter/smoke scripts.
**Feature pipeline** is centralized in `src/constants/featureSources.ts` (`FEATURE_SOURCE_DEFINITIONS` order matters; later sources win). Read: `getAllFeatures()` = merge + `dedupeFeatureUpgrades()`, then level-filter before use. Write mutated features via `updateFeatureInSources()` (walks sources backward). Catalog entries are read-only; mutate cloned copies on the character.

**Dependencies**: `next` `^16.4.5`, `react` `19.2.8`, `react-dom` `19.2.8`, `zustand` `^5.0.15`, `@tailwindcss/postcss` `^4.3.3`, `daisyui` `^5.7.20`, `vitest` `^5.1.2`.

**Test results**: 218 tests pass, 7 fail (all in `test/extended-play-tests.test.ts`). Failures are pre-existing and relate to multiclass assumptions, localStorage brittleness, and unknown feat names.

---

## Assumed load

Single-user personal character sheet. The app is designed for one person managing their own character in-browser. No backend, no concurrent writes, no multi-tenant data. Storage uses browser `localStorage` (single key, last-write-wins across tabs).

---

## Findings

### Must fix

1. **Multiclass assumptions — `classes[0]` everywhere** (multiple files)
   - **What this is**: Nearly every utility and store assumes exactly one class at `character.classes[0]`. `getLevelUpRequirements` (`src/utils/levelUp.ts:68`), `applyLevelUp` (`src/utils/levelUp.ts:68,107,199,200`), `CharacterStore.levelUpCharacter` (`src/stores/CharacterStore.ts:28-30`), `toCharacterSummary` (`src/storage/characterRepository.ts:21`), and subclass availability checks (`src/app/create/page.tsx:416-422`) all read only the first class entry.
   - **Problem**: Any character with multiple classes breaks — level-up only increments `classes[0].level`, subclass choices only apply to the first class, spellcasting only reflects the first class, and summaries only show the first class. The test suite confirms 4 multiclass tests fail.
   - **Fix**: Refactor `getLevelUpRequirements`, `applyLevelUp`, and `levelUpCharacter` to iterate all `character.classes` entries rather than hardcoding `[0]`. Update `toCharacterSummary` to handle multiple classes. The `LevelUpDecision` type and `applyLevelUp` function would need redesign to support per-class choices.
   - **If we skip it**: Multi-class characters will remain broken; the app will effectively only support single-class characters.

2. **`applyLevelUp` crashes when `character.hitPoints` is undefined** (`src/utils/levelUp.ts:204`)
   - **What this is**: `applyLevelUp` builds a new character object and accesses `character.hitPoints.current` and `character.hitPoints.max` at lines 204-205 without checking if `hitPoints` exists.
   - **Problem**: If a character has no `hitPoints` (e.g., created via raw store mutation, or imported from an old format), the function throws `TypeError: Cannot read properties of undefined (reading 'current')`, as the test failure confirms.
   - **Fix**: Add a guard: `const hp = character.hitPoints ?? { current: 0, max: 0 }` before line 204, or use optional chaining: `character.hitPoints?.current`.
   - **If we skip it**: Level-up fails silently or crashes for characters missing `hitPoints`.

3. **localStorage corrupt-data crash in `LocalCharacterRepository`** (`src/storage/localCharacterRepository.ts:118`)
   - **What this is**: `loadRecords()` calls `decodeTaggedJson(raw)` which can throw if stored data is corrupt. The catch-throw then throws `Error('Stored character data is corrupt: ...')` which propagates up and crashes the app.
   - **Problem**: If `localStorage` has garbage data (e.g., from a previous version, manual edit, or cross-browser sync), every subsequent app start crashes. The test `localCharacterRepository creates character in localStorage` fails because corrupt data causes an unhandled error.
   - **Fix**: In `loadRecords()`, return `{}` (empty records) on corrupt data instead of throwing, similar to the `raw === null` case at line 111. Or wrap the throw in a try/catch that logs and returns `{}`.
   - **If we skip it**: Any corrupt localStorage wipeout the character table and prevent app recovery.

### Should fix

4. **`addFeat` throws for feats not in `XPHB_FEATS`** (`src/utils/feats.ts:61`)
   - **What this is**: `addFeat` checks `Object.prototype.hasOwnProperty.call(XPHB_FEATS, featName)` and throws `Error('Unknown feat: ${featName}')` if the feat isn't in the catalog. The test suite includes feats like "Polearm Master" and "Actor Score Improvement" that aren't in the current `XPHB_FEATS` list.
   - **Problem**: Users who try to add feats not explicitly whitelisted get an hard error instead of a graceful "feat not found" or auto-registration. The two failing tests highlight this.
   - **Fix**: Instead of throwing, return the character unchanged, or log a warning. Alternatively, extend `XPHB_FEATS` with the missing feats if they are valid 5e content.
   - **If we skip it**: Adding any non-whitelisted feat will always crash; the feat management UI will be brittle.

5. **Background system incomplete — only 4 hand-written backgrounds, not all 13 PHB backgrounds applied**
   - **What this is**: `src/constants/backgrounds.ts` has 4 definitions (acolyte, criminal, sage, soldier). The create form (`src/app/create/page.tsx`) offers only these 4 plus "Custom". The `resolveBackground` function in `src/utils/createCharacter.ts:91-110` resolves them, but 9 other PHB backgrounds (charlatan, entertainer, folk hero, etc.) are missing. Background features/feats are not applied at create time beyond basic proficiencies.
   - **Problem**: Players can't create characters with most PHB backgrounds; background features are effectively missing from the character sheet.
   - **Fix**: Add the remaining 9 PHB background definitions to `src/constants/backgrounds.ts`, or pull them from the private-assets sources. Wire background feats/skills into `createCharacter()` and the feature pipeline.
   - **If we skip it**: Most background options remain unavailable; characters created with non-4 backgrounds will have minimal data.

6. **`takeShortRest` / `takeLongRest` may fail with undefined feature maps** (`src/utils/rest.ts`)
   - **What this is**: `resetOwnedFeatures` (`src/utils/rest.ts:85-148`) iterates `character.race?.features`, `character.features`, `character.backgroundFeatures`, `character.feats`, equipment, and armor. If any of these are `undefined` in unexpected ways, the function may not handle it gracefully.
   - **Problem**: Characters created without full feature sets (e.g., imported, edge cases) could cause subtle bugs during rest logic.
   - **Fix**: Add defensive null/undefined checks at the entry of `resetOwnedFeatures` and each `resetFeatureMap` call, returning the input unchanged on failure.
   - **If we skip it**: Rest logic may have edge-case bugs for characters with incomplete data.

7. **`resolveSpecies` fallback chain may return `undefined`** (`src/utils/createCharacter.ts:301-308`)
   - **What this is**: `createCharacter` calls `resolveSpecies(input.speciesName.trim())` with a fallback chain: Human → first available species → throws.
   - **Problem**: If `resolveSpecies` returns `undefined` (e.g., unknown species name), the function throws "No species data available to create a character." This is a hard fail rather than a graceful degradation.
   - **Fix**: Return a safe default (e.g., Human) instead of throwing, or add the unknown species to the data.
   - **If we skip it**: Creating characters with unrecognized species names always fails.

### Nice to have

8. **Spellcasting in multiclass only reflects first class** (confirmed test failure)
   - **What this is**: `createSorcererSpellcasting` and spell-related logic only look at `character.classes[0]`. The test `spellcasting in multiclass only reflects first class` expects level 4 spellcasting for a 4-level character but gets level 1 because only the first class is considered.
   - **Problem**: Multiclass spellcasters don't get spell slots from all their classes.
   - **Fix**: Sum spellcasting features across all classes in `createCharacter()` or `applyLevelUp()`, similar to how `getAllFeatures` merges features from all sources.
   - **If we skip it**: Multiclass spellcasters remain broken.

9. **`page.tsx` guard "only loads mock when store is empty"** (`src/app/page.tsx:2-4`)
   - **What this is**: The `Page` component checks if the store is empty before rendering mock characters. If a character IS in the store, it won't load the mock, which is correct. But if the store is somehow partially populated or stale, the guard may not work as intended.
   - **Problem**: Edge cases where store state is inconsistent could show blank sheet or incorrect mock.
   - **Fix**: Ensure the guard is robust — perhaps also check `character.name` or `character.level`.
   - **If we skip it**: Minor risk of inconsistent UI state.

10. **No persistence across refresh** (by design, noted in AGENTS.md and DESIGN.md)
    - **What this is**: The app explicitly states "No backend/persistence; character state is in-memory and lost on refresh." The `sync` command exists to pull submodule updates, not to persist character data.
    - **Problem**: Users expect their work to be saved; losing characters on refresh is a UX failure.
    - **Fix**: Implement server-backed storage or at least migrate the existing `localCharacterRepository` to a proper backend. This is a major feature addition.
    - **If we skip it**: Characters are always lost on refresh — this is acceptable per the project's stated goals but is a significant limitation.

11. **`CharacterClass.subclassLevel` not always present** (`src/types/class.ts:47`)
    - **What this is**: `CharacterClass` has `subclassLevel?: number` (optional). But many class definitions in `src/classes/` always set it (e.g., rogue.ts line 233: `subclassLevel: 3`, sorcerer.ts line 280: `subclassLevel: 1`). However, the type makes it optional, and some code paths may read `undefined`.
    - **Problem**: If a class entry doesn't have `subclassLevel`, subclass availability checks (`newLevel >= subclassLevel`) could fail or behave unexpectedly.
    - **Fix**: Ensure all class definitions set `subclassLevel`, or add a default in the code that reads it.
    - **If we skip it**: Rare edge case; most classes have it set.

12. **`FEATURE_SOURCE_ORDER` and source collision logic** — later sources win, but the order is fragile
    - **What this is**: `FEATURE_SOURCE_DEFINITIONS` in `src/constants/featureSources.ts:156-217` defines 5 sources (Race, Class, Background, Items, Feats) in order; later sources overwrite earlier ones on name collision. The comment says "later sources win on feature name collision."
    - **Problem**: If a feature name exists in multiple sources (e.g., a racial feature and a class feature with the same name), the order determines which "wins." This is intentional but fragile — adding a new source or reordering breaks things silently.
    - **Fix**: Add integration tests for feature collision scenarios, or document the order and collision resolution rule clearly.
    - **If we skip it**: Collision bugs may appear silently when new features are added.

13. **`getAllFeatures` doc says "Single-class only"** (`src/utils/feature.ts:52`)
    - **What this is**: The comment in `getAllFeatures` says `// Single-class only for now; multiclass should scale class features by their class level.`
    - **Problem**: This is a known limitation that was never addressed. Callers may assume features are resolved correctly for multiclass, leading to subtle bugs.
    - **Fix**: Either implement multiclass-aware scaling or update the doc and callers to explicitly handle the single-class limitation.
    - **If we skip it**: Documentation accurately reflects the limitation, but code may be misused.

14. **`createCharacter` does not validate `selectedSkills` count against class requirements** for all classes
    - **What this is**: The create form validates skill counts per class (Rogue needs 2, etc.) but only when `classStartingInfo` exists. If a class has no starting info, no validation occurs.
    - **Problem**: Players could submit a class with wrong skill counts and the form would accept it.
    - **Fix**: Add fallback validation or ensure all classes have starting info.
    - **If we skip it**: Minor form validation gap for edge-case classes.

15. **`calculateAC` in `src/utils/character.ts` uses `getModifiers` which may return `null`** — safely coalesced to `0` at line 21, but the pattern repeats.
    - **What this is**: `calculateAC` calls `getModifiers(character, { type: "ac", isWearingArmor: !!character.armor?.equipped }) ?? 0` — the `?? 0` handles the null return.
    - **Problem**: The null-coalescing pattern is correct but scattered; a missing `?? 0` on another caller could introduce a bug.
    - **Fix**: Centralize the pattern or add a linter rule.
    - **If we skip it**: Minor reliability concern; currently safe.

16. **`featureType` and `rechargeType` are `as const` but spread into feature objects** — potential type drift
    - **What this is**: `featureType` and `rechargeType` are `as const` const enums in `src/types/feature.ts`, but features from catalogs may have `type`/`recharge` as plain strings. The `withFeatureOverrides` function in `src/constants/classData.ts:55-70` spreads overrides into features, which could mismatch the const enum.
    - **Problem**: If a feature's `type` doesn't match `featureType`, TypeScript may not catch it at compile time (depending on strictness), and runtime behavior could be inconsistent.
    - **Fix**: Ensure all feature objects use the `featureType` enum values, or relax the enum to accept strings.
    - **If we skip it**: Type safety minor concern; runtime is fine.

17. **`src/private-assets` git submodule may be unavailable** (noted in AGENTS.md)
    - **What this is**: `AGENTS.md` warns `src/private-assets` is a git submodule with a private remote; it may be unavailable. The app has generated files committed app-side so it works offline, but if the submodule can't be cloned, conversion scripts fail.
    - **Problem**: New developers or CI environments without the private remote can't regenerate spells/items from source data.
    - **Fix**: Commit generated data app-side (already done) and ensure the submodule fallback works. Document the `npm run sync` command.
    - **If we skip it**: Occasionally unable to regenerate data from sources; but app works offline with committed data.

18. **No TypeGuard for `Feature.source` narrowing** — `source` is `classes | "Feat" | "Race" | "Background" | string` (union), but callers often do `instanceof` checks or string comparisons that may miss variants.
    - **What this is**: The `Feature.source` field is a union type, but many functions cast or compare it as if it's one specific variant.
    - **Problem**: Missed type narrowing could lead to runtime errors when a feature from an unexpected source is encountered.
    - **Fix**: Add type guards or exhaustive checking functions.
    - **If we skip it**: Minor type-safety issue; runtime works because the data is curated.

19. **`createCharacter` `features` field from `copyUnlockedClassFeatures` may not include all class features at level 1** — depends on catalog
    - **What this is**: `createCharacter` calls `copyUnlockedClassFeatures({ classes })` at line 322, which reads `CLASS_FEATURE_MAP` for the class. If the class catalog is incomplete or the feature map doesn't include level-1 features, the character starts without expected features.
    - **Problem**: New classes or subclasses may be missing starting features.
    - **Fix**: Ensure all class catalogs include level-1 features, or add a fallback in `createCharacter`.
    - **If we skip it**: New classes may start "featureless."

20. **`levelUpCharacter` in CharacterStore only increments `classes[0].level`** (`src/stores/CharacterStore.ts:28-30`)
    - **What this is**: The store's `levelUpCharacter` maps over `c.classes` but only increments `entry.level` when `index === 0`.
    - **Problem**: Same as finding #1 — multiclass level-up only works for the first class.
    - **Fix**: Increment the correct class entry based on which class the player is leveling (would require UI changes to let player choose).
    - **If we skip it**: Multiclass level-up broken.

---

## Verdict

The codebase is well-structured for a single-user, single-character D&D 5e sheet. The core systems — feature merging, spell casting, skill calculation, and AC — work correctly for the primary use case (single-class characters). However, there are several critical assumptions hardcoded around `classes[0]` that break multiclass support, and the localStorage layer is fragile against corrupt data. The test suite confirms 7 pre-existing failures, 4 of which are multiclass-related.

**Most urgent**: Fix the multiclass assumptions (findings #1, #8, #13, #20) and the `applyLevelUp` crash (finding #2). These are the highest-impact bugs because they affect the app's core functionality for any character that isn't a single-classed level 1.

**Medium urgency**: Fix localStorage corrupt-data handling (#3) and `addFeat` unknown-feat throwing (#4) to prevent data loss and UI crashes.

**Lower urgency**: Complete the background system (#5), improve species/resolve fallback (#7), and add missing PHB backgrounds.

The app is functional for its stated target (single-class characters, one user) but would need significant refactoring to support multiclass characters or robust persistence.

---

## Lean

- **Lines**: ~7,800 lines of hand-written app source (excluding node_modules, tests, gitignored scratch scripts, private-assets submodule, and the ~19,200 lines of generated spell/item/sorcerer data)
- **Dependencies possible to remove**: None critical — all installed dependencies (next, react, zustand, tailwind, daisyui) are required for the app framework and UI. `babel-plugin-react-compiler` was removed by switching to Next 16's native Rust React Compiler (`experimental.turbopackRustReactCompiler`), which keeps `reactCompiler: true` without the Babel plugin.
- **Dependencies possible to consolidate**: The `FEATURE_UPGRADES` table has 2 entries (`Superior Darkvision`, `Devil's Sight` → `Darkvision`). No other unused dependencies found.

---

## Not checked

- Full private-assets submodule data (`src/private-assets/sources/`) — was referenced but not fully audited. The conversion scripts (`convertItems.ts`, `genSpells.mjs`, etc.) and raw 5etools JSON were mentioned in DESIGN.md but not read in detail.
- Image/video assets and the GitHub Pages deployment config.
- Accessibility audit of the UI components.
- Performance profiling of the feature merge pipeline at scale (>30 features).
- Security review of localStorage handling or any backend integration.
- Cross-browser compatibility of the Tailwind/DaisyUI components.
- The `extended-play-tests.test.ts` test file beyond the 7 failures (218 other tests pass, suggesting the core logic is solid).
- Any npm audit or vulnerability scanning of dependencies.
