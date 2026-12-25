# Design notes

Small map of the codebase for whoever changes it next. If this file and the code disagree, the code wins; fix the file.

## In one paragraph

A Next.js App Router app that renders a D&D 5e character sheet in the browser. There is no backend and no persistence: the character lives in a Zustand store and is lost on refresh. Rule math lives in `src/utils`, data catalogs live in `src/private-assets` (a git submodule), and UI components only read the store and call those helpers.

## What lives where

| Path | What it is |
| --- | --- |
| `src/app/page.tsx` | The sheet. Loads the mock Rogue into the store if no character is loaded. |
| `src/app/create/page.tsx` | Character creation form. Calls `createCharacter`, stores the result, redirects to `/`. |
| `src/stores/CharacterStore.ts` | The one character (`character`, `setCharacter`, `updateCharacterField`, `levelUpCharacter`). |
| `src/stores/FocusStore.ts` | Which item/feature is open in the side panel (`FocusCol`). |
| `src/types/*` | Plain data shapes. `character.ts` is the root; the rest are parts of it. |
| `src/utils/createCharacter.ts` | Builds a full `Character` from form input (stats, HP, skills, equipment, starting features). |
| `src/utils/character.ts` | AC, initiative, weapon attack bonus. |
| `src/utils/spell.ts` | Spell attack bonus, save DC, casting (spends slots), restoring slots. |
| `src/utils/modifiers.ts` | Sums `Feature.modifiers` for a context (attack roll, save, skill, stat, AC). |
| `src/utils/feature.ts` | `getAllFeatures` (all sources merged + upgrades deduped) and charge helpers. |
| `src/utils/featureUnlocks.ts` | Level gating: clone catalog feature onto the character, `isFeatureUnlockedAtLevel`. |
| `src/utils/featureUpgrades.ts` | `FEATURE_UPGRADES` table: stronger feature removes weaker ones. |
| `src/utils/species.ts` | Species resolver: merge subspecies, apply creation-time choice picks. |
| `src/utils/skills.ts`, `savingThrows.ts`, `stats.ts` | Small formulas. |
| `src/constants/featureSources.ts` | **The feature pipeline.** Source order, collect/update per source, class catalog copy. |
| `src/constants/featureUpgrades.ts`, `backgrounds.ts`, `character.ts` | Tables and constants. `backgrounds.ts` is the current background data. |
| `src/classes/rouge.ts` | Starting info (proficiencies, equipment, skills) for Rogue only. |
| `src/components/charSheets/newCharSheet.tsx` | The sheet layout: stats, skills, HP, AC, etc. |
| `src/components/charBox/*` | Tabs: Actions, Spells, Inventory, Character features. |
| `src/components/lib/*` | Focus panel cards (`FocusCol`, `ItemCard`, `FeatureCard`). |
| `src/private-assets/` | Submodule. Species data, generated class/subclass features, class starting info, mocks, converter scripts. Treat generated files as read-only; regenerate with the scripts there. |

## How a character flows

1. **Create.** `app/create/page.tsx` collects input → `createCharacter()` returns a complete `Character` → `setCharacter()` → redirect.
2. **Store.** All edits go through `updateCharacterField(key, value)`. Components never mutate `character` directly (helpers like `castSpell` currently do mutate nested objects; new code should copy instead).
3. **Read.** Components call pure helpers (`calculateAC`, `calculateSkillModifier`, `getAllFeatures`, `getModifiers`, ...) on every render.
4. **Level up.** `levelUpCharacter()` raises `level`, copies newly unlocked class/subclass features from the catalog onto `character.features`, and reports newly unlocked race feature names.

## Features: the part to understand first

A character's effective feature set is assembled from several places on the character. `FEATURE_SOURCE_DEFINITIONS` in `src/constants/featureSources.ts` is the single list and its order matters (later sources win on name collision):

1. `race.features` (from species resolution)
2. `features` (owned class + subclass copies, cloned from catalogs)
3. `backgroundFeatures`
4. equipped/attuned items' `grantsFeatures` (derived, not copied)
5. `feats`

The read path is always:

`getAllFeatures(character)` = `mergeFeaturesFromAllSources` → `dedupeFeatureUpgrades`

then callers apply `getUnlockedFeaturesByLevel(..., character.level)` before using them.

The write path for a mutated feature (spent a charge, picked a selection) is `updateFeatureInSources`, which walks the sources backwards and writes into the first one that owns that feature name.

Two rules that follow from this:

- **Catalog entries are read-only.** Class/subclass catalogs in `private-assets` are shared module state. Only copies on the character are mutated (`cloneFeatureInstance`).
- **Adding a new feature source** means adding one entry to `FEATURE_SOURCE_DEFINITIONS` (collect + update) and a field on `Character`. Nothing else in the pipeline needs to change.

## Where a change usually goes

- **New rule formula** (attack bonus, save DC, carry weight...): put it in the matching `src/utils` file as a pure function taking `Character`, then call it from the component. Read bonuses through `getModifiers(character, context)` so features can modify them.
- **New derived stat on the sheet:** helper in `utils`, display in `newCharSheet.tsx`.
- **New stored field:** add to `types/character.ts`, set a default in `createCharacter.ts`, then edit via `updateCharacterField`.
- **New class / subclass / species:** regenerate data in `private-assets`, then register it in `CLASS_FEATURE_MAP` / `SUBCLASS_FEATURE_MAP` (`private-assets/data/classes/index.ts`) or the species data. Add starting info in `src/classes/<name>.ts` and `CLASS_STARTING_INFO` if the class should be creatable. `DEFAULT_HIT_DIE` in `createCharacter.ts` must list the class too.
- **New feature modifier:** add the target/context in `types/modifiers.ts`, then add `modifiers: [{ target, value | valueFrom, condition }]` to the feature data.

## Mapping TODO.md to the code

- **Stat-based charges on features** — `Feature.chargesFrom` exists in `types/feature.ts` but nothing reads it. Wire it where charges are displayed/consumed (`components/lib/FeatureCard.tsx`, `utils/feature.ts`). `charges`/`chargesUsed` are per-feature-instance fields on the character copy.
- **Character has multiple classes with levels** — currently `Character.class: string` and `Character.level: number` are single values. Every place that reads `character.class` is in `constants/featureSources.ts` (catalog lookup), `newCharSheet.tsx` (display), `createCharacter.ts`. Replacing `class` with a list of `{ class, subclass, level }` touches those, plus `levelUpCharacter`, `getCatalogFeaturesForCharacter`, and `createCharacter`.
- **Split features by source (class, feat, race, background)** — already partly done: the five sources exist. The missing piece is the UI grouping in `charBox/characterFeatureBox.tsx` (it flattens `getAllFeatures`) and making sure every new feature lands in the right owning map. `source` on `Feature` is display text, not the owning map.
- **Race object** — done as `Species` (`types/species.ts`, `utils/species.ts`, `private-assets/data/species.ts`). Creation form does not yet expose subspecies or species picks; `createCharacter` calls `resolveSpecies(name)` with no options.
- **Background object** — `types/background.ts` (`Background`) and a generated `private-assets/data/backgrounds/generated/phb.backgrounds.ts` exist, but creation uses the hand-written `constants/backgrounds.ts` (equipment only, no skills/feats). Moving creation to the generated `Background` data means updating `createCharacter.ts`, `app/create/page.tsx`, and `constants/backgrounds.ts`.

## Gotchas

- **State is in memory only.** Refresh loses the character. Anything saved elsewhere must come back through `setCharacter`.
- **`page.tsx` only loads the mock when the store is empty.** Keep that guard, or creating a character stops working.
- **Some helpers read the store directly.** `calculateSpellAttackBonus` / `calculateSpellSaveDC` in `utils/spell.ts` read `useCharacterStore`; most others take `Character` as a parameter. Prefer passing `character` in new code.
- **`castSpell` and the restore helpers mutate `spellcasting` in place** before saving. Copy before editing if you touch them.
- **No test runner.** `npm run lint` currently fails (mostly `no-explicit-any`), and `tsc --noEmit` reports errors only from `private-assets/scripts`. Verify rule changes with a throwaway script or the `smoke*.ts` scripts in `private-assets/scripts`.
- **`src/private-assets` is a git submodule** with a private remote. Do not move app logic into it; do not edit generated data by hand.
