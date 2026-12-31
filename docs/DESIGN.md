# Design notes

Small map of the codebase for whoever changes it next. If this file and the code disagree, the code wins; fix the file.

## In one paragraph

A Next.js App Router app that renders a D&D 5e character sheet in the browser. Characters are stored locally in `localStorage` through a repository of encoded records and edited through pure command reducers; the sheet reads them through a session provider that mirrors the active record into a Zustand store. Mock sheets use an in-memory repository and reset on refresh. Rule math lives in `src/utils`, data catalogs live in `src/private-assets` (a git submodule), and UI components dispatch commands or add roll results rather than mutating character state.

Storage/API/offline architecture (partly implemented: local repository + commands; server/Postgres/API/offline are still planned): `src/private-assets/notes/superpowers/specs/2026-12-28-storage-architecture-design.md`.

## What lives where

| Path | What it is |
| --- | --- |
| `src/app/page.tsx` | Placeholder dev login with Continue link to `/characters`. |
| `src/app/characters/page.tsx` | Lists saved characters (open/delete), Create link, and demo mock links. |
| `src/app/character/[id]/page.tsx` | Loads one saved record and renders the sheet inside `CharacterSessionProvider`. |
| `src/app/create/page.tsx` | Character creation form: two-column layout (grouped sections + chip pickers on the left, live character preview and submit actions on the right). The preview calls `createCharacter` with the current form state, so it uses the same rules as the final character. Saves through the repository and redirects to `/character/[id]`. |
| `src/stores/CharacterStore.ts` | Active read-model character (`character`, `setCharacter`) plus legacy `levelUpCharacter` used by tests/smoke; edits go through session commands. |
| `src/components/CharacterSessionProvider.tsx` | Session hook/context: active record, serialized `dispatchCommand`, busy/error state, roll log (`addRoll`/`clearRolls`), and `useCharacterSession`. |
| `src/storage/*` | Repository contract, tagged JSON codec/migrations, local (`localStorage`) and in-memory adapters. |
| `src/types/commands.ts`, `src/utils/characterCommands.ts` | Command union and pure `applyCharacterCommand` reducer shared by repositories and the API later. |
| `src/utils/rolls.ts`, `src/utils/levelUp.ts`, `src/utils/feats.ts`, `src/utils/rest.ts` | Dice rolls + Lucky, guided level-up rules, Extra Feats add/remove, and rest rules. |
| `src/components/character/*` | Alignment grid, sheet toolbar, roll log (Lucky), currency panel, feat manager, level-up dialog. |
| `src/stores/FocusStore.ts` | Which item/feature is open in the side panel (`FocusCol`). |
| `src/types/*` | Plain data shapes. `character.ts` is the root; the rest are parts of it. |
| `src/utils/createCharacter.ts` | Builds a full `Character` from form input (stats, HP, skills, equipment, starting features). |
| `src/utils/character.ts` | AC, initiative, weapon attack bonus. |
| `src/utils/spell.ts` | Spell attack bonus, save DC, casting (spends slots), restoring slots. |
| `src/utils/modifiers.ts` | Sums `Feature.modifiers` for a context (attack roll, save, skill, stat, AC). |
| `src/utils/feature.ts` | `getAllFeatures` (all sources merged + upgrades deduped + scaling resolved) and charge helpers. |
| `src/utils/featureScaling.ts` | `resolveFeatureScaling`: applies a feature's level-scaling tiers at read time without mutating it. |
| `src/utils/featureUnlocks.ts` | Level gating: clone catalog feature onto the character, `isFeatureUnlockedAtLevel`. |
| `src/utils/featureUpgrades.ts` | `FEATURE_UPGRADES` table: stronger feature removes weaker ones. |
| `src/utils/species.ts` | Species resolver: merge subspecies, apply creation-time choice picks. |
| `src/utils/skills.ts`, `savingThrows.ts`, `stats.ts` | Small formulas. |
| `src/constants/featureSources.ts` | **The feature pipeline.** Source order, collect/update per source, class catalog copy. |
| `src/constants/classData.ts` | App-side class registry: merges private generated catalogs with app-side class data, applies feature scaling overlays (Rogue Sneak Attack), and exports subclass levels, spell-pick options, draconic ancestors, and starting spellcasting. Import class maps/options from here. |
| `src/constants/spells.ts` | Generated PHB spell catalog (from `private-assets/sources/spells`): all 319 SRD/Basic Rules spells for the 8 PHB casting classes across levels 0–9 plus 5 grandfathered non-SRD Sorcerer spells. Exports `PHB_SPELLS`, `PHB_SPELLS_BY_CLASS`, and the existing Sorcerer cantrip/1st-level pick maps. |
| `src/constants/items.ts` | Generated PHB base items (from `private-assets/sources/items-base.json` via `private-assets/scripts/convertItems.ts`) used by the inventory picker. Committed app-side so the app works offline. |
| `src/constants/featureUpgrades.ts`, `backgrounds.ts`, `character.ts` | Tables and constants. `backgrounds.ts` is the current background data. |
| `src/classes/rouge.ts` | Starting info (proficiencies, equipment, skills) for Rogue; features come from the private generated catalog. |
| `src/classes/sorcerer.ts` | Sorcerer starting info, draconic ancestor damage types, starting spellcasting/slots, and re-exports of the generated PHB feature/subclass catalogs. |
| `src/classes/generated/sorcerer.*.ts` | App-side generated PHB Sorcerer features and subclasses (Draconic Bloodline, Wild Magic), produced from `private-assets/sources/class/class-sorcerer.json` via the private converters. |
| `src/components/charSheets/newCharSheet.tsx` | The sheet layout: stats, skills, HP, AC, etc. |
| `src/components/charBox/*` | Tabs: Actions, Spells, Inventory (`inventoryBox` with the PHB base-item picker in `itemPicker.tsx` and custom-item form `newItemForm.tsx`), Character features. |
| `src/components/lib/*` | Focus panel cards (`FocusCol`, `ItemCard`, `FeatureCard`). |
| `src/private-assets/` | Submodule. Species data, generated class/subclass features, class starting info, mocks, converter scripts, and raw `sources/` data (see below). Treat generated files as read-only; regenerate with the scripts there. |
| `src/private-assets/sources/` | **Where to pull game data from.** Raw 5etools JSON (classes, spells, species, etc.) — the canonical source for new or expanded options. Read-only; never hand-edit. See "Pulling data from `sources`". |

## How a character flows

1. **Create.** `app/create/page.tsx` collects input → `createCharacter()` returns a complete `Character` → `repository.create(DEV_USER_ID, character)` → redirect to `/character/[id]`.
2. **Session/edit.** `CharacterSessionProvider` loads the record, mirrors it into Zustand (`setCharacter`) for legacy readers, and exposes `dispatchCommand(command)`. Dispatch serializes calls, runs the pure command reducer through the repository, updates the record/read model, and surfaces errors into the toolbar error banner. Components use local drafts and commit on blur/Enter; they never mutate `character`.
3. **Read.** Components call pure helpers (`calculateAC`, `calculateSkillModifier`, `getAllFeatures`, `getModifiers`, ...) on every render.
4. **Level up.** The toolbar opens `LevelUpDialog`, which builds `LevelUpDecisions` (HP average/rolled, subclass, ASI/feat with ability picks, Expertise picks, Sorcerer spells) and dispatches `{ type: "levelUp", decisions }`; `applyLevelUp` validates and copies unlocked features. Multiclass UI is not built yet.
5. **Rest / rolls.** Short and Long Rest buttons live in the Extras tab (alongside Extra Feats) and dispatch rest commands for every class. Attack/skill/save/spell/feature roll buttons append `RollResult` entries to the session roll log; Natural d20 rolls offer Use Lucky when a Lucky feature has charges left.
6. **Mocks.** `/mock/[slug]` creates a fresh in-memory repository seeded from a cloned mock character on mount; edits work locally and reset on refresh/switch.

## Features: the part to understand first

A character's effective feature set is assembled from several places on the character. `FEATURE_SOURCE_DEFINITIONS` in `src/constants/featureSources.ts` is the single list and its order matters (later sources win on name collision):

1. `race.features` (from species resolution)
2. `features` (owned class + subclass copies, cloned from catalogs)
3. `backgroundFeatures`
4. equipped/attuned items' `grantsFeatures` (derived, not copied)
5. `feats`

The read path is always:

`getAllFeatures(character)` = `mergeFeaturesFromAllSources` → `dedupeFeatureUpgrades` → resolve each feature's `scaling` with `character.level`

then callers apply `getUnlockedFeaturesByLevel(..., character.level)` before using them. `Feature.scaling` holds tiers keyed by minimum class level; currently it is read-time only and uses total level (single class), so multiclass must switch it to the granting class's level.

The write path for a mutated feature (spent a charge, picked a selection) is `updateFeatureInSources`, which walks the sources backwards and writes into the first one that owns that feature name.

Two rules that follow from this:

- **Catalog entries are read-only.** Class/subclass catalogs in `private-assets` are shared module state. Only copies on the character are mutated (`cloneFeatureInstance`).
- **Adding a new feature source** means adding one entry to `FEATURE_SOURCE_DEFINITIONS` (collect + update) and a field on `Character`. Nothing else in the pipeline needs to change.

## Pulling data from `sources`

`src/private-assets/sources/` holds raw 5etools JSON and is the source of truth for game data. When adding or expanding species, classes, subclasses, spells, equipment, or backgrounds, pull from here instead of hand-authoring rules data or copying from memory.

- **Classes:** `sources/class/class-<name>.json` (PHB/XPHB blocks with hit die, saving throws, skill lists, starting equipment, and feature/subclass references).
- **Spells:** `sources/spells/spells-phb.json` (definitions) plus `sources/spells/sources.json` (which class learns which spell). Spell definitions do not carry a class list, so filter `sources.json` for `{ name: "<Class>", source: "PHB" }` first; names missing from `spells-phb.json` come from other source files.
- **Conversion:** prefer the existing converters in `src/private-assets/scripts/` (`convertclass.ts`, `convertSubclass.ts`, ...). `convertSubclass.ts` currently has a stale `@/scripts/fiveEtoolsText` import; copy it to gitignored `src/scripts/` and fix the import to `@/private-assets/scripts/fiveEtoolsText` rather than editing the submodule.
- **Where output goes:** generated Sorcerer files live app-side in `src/classes/generated/`; generated spells live in `src/constants/spells.ts` (regenerate with `node src/private-assets/scripts/genSpells.mjs`; it maps schools, time, range, components, durations, saves, attack rolls, damage, ritual, cantrip scaling, strips 5etools tags, includes SRD spells for the 8 PHB casting classes plus 5 legacy non-SRD Sorcerer spells); PHB base items live in `src/constants/items.ts` (regenerate with `npx tsx --tsconfig tsconfig.json src/private-assets/scripts/convertItems.ts`). Do not hand-edit generated files or anything under `private-assets`.
- **Wiring:** new generated data must still be registered in `src/constants/classData.ts` (feature map, subclass map, starting info, subclass level, spell-pick options, etc.) before the UI or `createCharacter` will use it. Scratch scripts under `src/scripts/` are gitignored.

## Where a change usually goes

- **New rule formula** (attack bonus, save DC, carry weight...): put it in the matching `src/utils` file as a pure function taking `Character`, then call it from the component. Read bonuses through `getModifiers(character, context)` so features can modify them.
- **New derived stat on the sheet:** helper in `utils`, display in `newCharSheet.tsx`.
- **New stored field:** add to `types/character.ts`, set a default in `createCharacter.ts`, then edit via `updateCharacterField`.
- **New class / subclass / species:** generated data in `private-assets` goes through `src/constants/classData.ts`; classes not converted there yet live app-side under `src/classes/generated/` (converted from `private-assets/sources/class/class-*.json`) plus a hand-authored `src/classes/<name>.ts` for starting info, equipment, and spellcasting, then get added to `classData.ts` (feature map, subclass map, starting info, subclass level, optional starting spellcasting/spell picks). A class needs an entry there before it appears in the create dropdown. If the class should be creatable, its hit die value must be in `CLASS_HIT_DIE` in `src/utils/classRules.ts`. Add class-level scaling metadata to `CLASS_FEATURE_SCALING` in `classData.ts` rather than editing generated files.
- **New feature modifier:** add the target/context in `types/modifiers.ts`, then add `modifiers: [{ target, value | valueFrom, condition }]` to the feature data.

## Mapping TODO.md to the code

- **Stat-based charges on features** — `Feature.chargesFrom` exists in `types/feature.ts` but nothing reads it. Wire it where charges are displayed/consumed (`components/lib/FeatureCard.tsx`, `utils/feature.ts`). `charges`/`chargesUsed` are per-feature-instance fields on the character copy.
- **Character has multiple classes with levels** — `Character.classes` is a list of `{ class, subclass?, level }` (`CharacterClass` in `types/class.ts`); `Character.level` remains the total. `createCharacter` creates one entry, feature unlock catalogs merge per class entry, and `levelUpCharacter` currently increments the first class entry. Multiclass UI / per-class level-up flow is not built yet.
- **Split features by source (class, feat, race, background)** — already partly done: the five sources exist. The missing piece is the UI grouping in `charBox/characterFeatureBox.tsx` (it flattens `getAllFeatures`) and making sure every new feature lands in the right owning map. `source` on `Feature` is display text, not the owning map.
- **Race object** — done as `Species` (`types/species.ts`, `utils/species.ts`, `private-assets/data/species.ts`). Creation form does not yet expose subspecies or species picks; `createCharacter` calls `resolveSpecies(name)` with no options.
- **Background object** — `types/background.ts` (`Background`) and a generated `private-assets/data/backgrounds/generated/phb.backgrounds.ts` exist. `createCharacter` stores the selected `Background` object (cloned from generated data for predefined keys, or a minimal custom background), while the create form still offers only the four hand-written options in `constants/backgrounds.ts` and does not yet apply background skills/feats or all 13 PHB backgrounds.

## Gotchas

- **Saved characters live in `localStorage`; mocks are in-memory only.** Mock `/mock/[slug]` edits reset on refresh; saved `/character/[id]` records persist through the repository. Anything loaded elsewhere must come back through `setCharacter`.
- **Commands are the only write path.** Do not call `setCharacter` for edits; dispatch a command from the session. `updateCharacterField` was removed; `levelUpCharacter` remains only for legacy tests/smoke.
- **Root `/` is a dev login placeholder.** It links to `/characters`; mock demos still live at `/mock/[slug]`.
- **Limitations:** single local dev user (`DEV_USER_ID`), no auth/server/offline cache yet; backgrounds in the create form still use the four hand-written options; multiclass UI, spell-learning flows, and per-class feature scaling are not built yet.
- **Spell helpers are pure and take `Character`.** `calculateSpellAttackBonus` / `calculateSpellSaveDC` / `castSpell` / restore/rest helpers in `utils/spell.ts` return updated copies instead of reading or mutating the store.
- **Proficiency bonus is derived from level.** Use `calculateProficiencyBonus(character.level)` from `utils/proficiency.ts`; there is no stored `Character.proficiencyBonus` field.
- **Tests:** `npm test` runs Vitest unit tests under root `test/` as `test/**/*.test.ts` (shared fixtures in `test/fixtures.ts`; `@/*` alias in `vitest.config.mts`); `npm run test:watch` for watch mode. `npm run lint` passes; `tsc --noEmit` reports errors only from `private-assets/scripts`. Smoke scripts remain in `private-assets/scripts` (some are stale; `smokeFeatureUnlocks.ts` passes, `smokeItems.ts` passes, `smokeSpecies.ts` currently has broken imports).
- **`src/private-assets` is a git submodule** with a private remote. Do not move app logic into it; do not edit generated data by hand.
