# Extended Play Design

Date: 2026-12-29
Status: Proposed (awaiting user approval)

## Intent and why

The D&D 5e character sheet can create a Rogue and display calculated stats, but it is not usable across a real play session. Refreshing loses the character, non-casters have no rests, leveling up exists only as an unused store function, there are no dice rolls, and several sheet fields look editable but never save. The goal of this change is to make a Rogue (and existing caster mocks) playable over an extended session in the web app, while putting the rules and persistence seams in place so a future Expo/React Native app can reuse them.

## Goals

- Persist created characters locally, list them, and reopen them by URL across refreshes.
- Put rules, commands, serialization, and repository interfaces in framework-free modules reusable by a future mobile app.
- Follow 5e rules for short/long rests, guided level-up, Extra Feats, background skills/features, and the approved Rogue helper features.
- Add an in-app dice roller/log and manual apply controls; the app assists, it does not enforce combat.
- Make the approved sheet fields actually save, add currency, Background, and Notes tabs, and use a 3x3 alignment grid.
- Keep the mock characters as disposable demos.

## Non-goals / anti-goals

- Not building the Postgres/Drizzle backend, REST API, sessions, OAuth, or cookies now. The root login is a placeholder.
- No multiclassing, no character deletion from mocks, no combat turn tracker, enemy/initiative tracker, reactions enforcement, or automatic damage/heal application from enemy actions.
- No editing race or background after creation; no changing class or level manually.
- No untrusted HTML/Markdown rendering; all character text renders as plain text.
- Do not derive feature behavior from free-text descriptions. `chargesFrom` stays unused unless a future feature defines it.
- Do not add a generic "save entire character" command that bypasses semantic commands.

## Constraints

- Next.js 16 App Router, React 19, TypeScript, Zustand, Tailwind/DaisyUI, React Compiler enabled.
- `src/private-assets` is a read-only submodule; app logic and corrections belong in `src/`, not there.
- Core modules under `src/utils`, `src/types`, `src/constants`, and `src/storage` for persistence/commands/codec must not import React, Next, Zustand, `window`, or `document`. Browser `localStorage` is accessed only by the web storage adapter.
- Keep `@/*` imports and existing code conventions; add Vitest unit tests under `test/` for rule and storage logic. Vitest is node-only (no jsdom/RTL).
- Persisted character documents contain `Set` and `Map` values (`Character.proficiencies`, `race.languages`, `background.proficiencies`, feature `selection`, item sets and contained items), so plain `JSON.stringify` is not safe. Documents carry a schema version.
- Preserve `/mock/[slug]` demo pages/switch UI. Mock edits must reset on each visit/refresh.

## Approaches considered

### A. Build the backend/storage spec now

Implement Postgres + Drizzle, `/api/v1`, auth seam, and commands before extended play. Trades speed and setup complexity for immediate multi-device persistence. Rejected because mobile is a far-future goal.

### B. Shared core + local adapter now (chosen)

Build the framework-free rules/commands/codec/repository seam now and a local browser adapter. The UI talks only to an async repository. Later, add API/backend confirmation behind the same interface and migrate local records with a one-time import/export. This is the user's chosen path: “I expect the mobile app to a far future endeavour for now we should do path b”.

### C. Browser-storage-only ad hoc fixes

Call `localStorage` and mutate Zustand directly in components. Least upfront work, but cannot share core with Expo, loses Set/Map data without a codec, and would be rewritten for mobile. Rejected.

## Approved product decisions

### Persistence, login, routes

- Root `/` becomes a placeholder login page with a Continue button. Continue signs in as a fixed development user and goes to `/characters`. Real auth is deferred.
- `/characters` is “My Characters”: list saved characters with name, summary, and updated time; Create button; open links; delete with confirmation; a demo-mocks section linking to existing `/mock/[slug]` pages. Show loading, empty, and storage-error states.
- `/character/[id]` loads that character from storage and renders the sheet. Reload keeps the character. Unknown/missing id shows a clear message and link back to `/characters`.
- `/create` still creates a character, but saves it through the repository and navigates to `/character/[id]`. Cancel/back goes to `/characters`.
- `/mock/[slug]` keeps its top bar and switch-mock UI, but uses an ephemeral in-memory repository seeded from the mock for edits. Every visit/refresh resets to mock data.
- No generic server-side rendering of browser storage: pages that touch it are client components and access it in effects/client-only module initialization.

### Rests (5e)

Move rest buttons out of `SpellBox` so they are always available, including for non-casters. They dispatch `takeShortRest`/`takeLongRest` commands.

- Short rest: reset features whose `recharge === "Short"`, reset spell resources that recharge on a short rest (pact slots and `freeCasts.reset === "shortRest"`), clear `usedThisTurn` flags. Do **not** touch HP, hit dice, death saves, temporary HP, leveled spell slots, or long-rest charges. The player handles healing and hit-die usage manually on the sheet.
- Long rest: set current HP to max, temporary HP to 0, reset death saves (`successes: 0`, `failures: 0`, `isStabilized: false`), recover spent hit dice up to half the character's total Hit Dice rounded down with a minimum of 1 (5e: level 5 with 2 spent recovers both; capped at spent), reset features whose `recharge` is `"Short"`, `"Long"`, or `"Dawn"` (leave `"Other"`/undefined unchanged), reset all spell resources that reset on a long rest (`freeCasts.reset !== "other"`, leveled slots, pact slots), clear `usedThisTurn`.
- Feature charge reset must update the owned feature instances across all feature maps (race, class, background, item grants, feats) without mutating inputs. Watch catalog keys that differ from `feature.name` (for example `"Expertise (Level 6)"`, `"Ability Score Improvement (Level 8)"`).

### Dice roller and rules helpers

- In-app roller with manual apply, not a combat engine. Roll buttons appear on skills, saving throws, equipped weapon attacks/damage, spell attacks/damage where data exists, and feature damage/roll helpers. Results append to a visible roll log (in-memory per session, not persisted) with label, individual dice, modifier, total, and relevant flags. All rolls accept an injected RNG for tests; default uses `Math.random`.
- Manual HP actions near current HP: Damage (reduces temporary HP first, then current HP) and Heal (up to max), with a small amount input. Direct current/max/temp HP inputs remain possible via commands. Death save controls stay. No automatic death-save changes.
- Reliable Talent: when the character has the unlocked Rogue Reliable Talent feature, proficient/expertise skill rolls treat a d20 result of 9 or lower as 10 (log the natural die and adjusted value). `calculateSkillModifier` itself stays pure math; apply this in the d20 roll helper.
- Slippery Mind: while the unlocked Rogue Slippery Mind feature is present, Wisdom saving throws count as proficient for display and rolls without mutating `character.savingThrows`. Use a shared helper such as `isSavingThrowProficient(character, stat)` in `calculateSavingThrow` and save rolls.
- Sneak Attack: shown with a roll button for its resolved scaling dice, and a manual “used this turn” toggle (`usedThisTurn?: boolean` on `Feature`, updated in place). No enforcement that a turn happened; rests clear the flag.
- Lucky: when the character owns a feature named `Lucky` with an available charge, a d20 roll result offers “Use Lucky” to spend one charge (persisted command), roll one additional d20 with injected RNG, and take the higher die; log both dice and the chosen result. It is a helper, not automatic.
- Limited-use features use `charges`/`chargesUsed`; missing `chargesUsed` is treated as 0 for display and commands (needed by the mock Rogue's custom Lucky feat). Add app-side metadata override for Rogue `Stroke of Luck` (`charges: 1`, `recharge: Short`) where class feature overrides already live; other features are not parsed from description text.
- Feature/class feature listings use level-filtered unlocked features consistently (`getUnlockedFeaturesByLevel(getAllFeatures(...), level)`), including the Character tab.
- Out of scope for helpers: movement, reactions, enemy-dependent features, exact combat turn order; those remain descriptions/toggles. `chargesFrom` remains unsupported and documented as such.

### Guided level-up and Extra Feats

- Add a guided Level Up flow (dialog or dedicated panel) on the character sheet when level < 20. It computes decisions, previews newly unlocked features, and submits one semantic `levelUp` command so the update is atomic on success.
- Flow steps, shown only when relevant for the next level:
  1. Class/level confirmation and HP gain: display average (`floor(hitDie / 2) + 1 + CON modifier`) or roll the class hit die in-app (display the rolled die); gain is at least 1. Command receives either average mode or the die roll and applies it to both max and current HP.
  2. Subclass choice when the new class level reaches the class subclass level and none is set. Validate against the class's subclass catalog. Apply it before copying unlocked features so level-3 Rogue subclass features are unlocked. (Sorcerer's subclass level is 1; existing characters without a subclass are prompted if leveling to >= 1.)
  3. ASI or feat when the newly unlocked class features include an “Ability Score Improvement” entry (Rogue levels 4, 8, 10, 12, 16, 19; catalog keys are suffixed). Require either the `Ability Score Improvement` feat or another `XPHB_FEATS` feat. Reuse `addFeat` validation for ability choices; no prerequisite checks. The descriptive class ASI feature is still copied into class features. Repeatable feats (such as `Ability Score Improvement`, `Magic Initiate`, and `Skilled` when `metadata.repeatable` is true) can be taken again; each copy is a separate feat instance. Use pre-feat CON for the level-up hit-die roll/average gain, then apply the feat and its CON HP adjustment across the new total level (see below).
  4. Expertise when the newly unlocked class feature is the level-6 Expertise entry (key `"Expertise (Level 6)"`). Require exactly two distinct choices from proficient (not already expertise) skills or proficient tools, excluding picks already chosen for level-1 Expertise; mark selected skills as expertise and record the selection on the owned level-6 feature.
  5. Spells for classes with existing spell data (currently Sorcerer only): show the available Sorcerer cantrip/level-1 spell pool and let the player manage known spells for the level-up (add/remove/swap within the existing pool). Because app data has no per-level spells-known table or higher-level Sorcerer spell list, do not enforce known-count or spell-level prerequisites; document this limitation. Refresh leveled slot maxima from `SORCERER_SLOTS_BY_LEVEL[newLevel]`, preserving used counts for existing slots and adding new slots unused; preserve existing spell entries/free-cast state where unchanged. Other classes have no spell pick data and skip this step.
  - Level-up increments the single class entry and character level, copies newly unlocked class/subclass/race features via existing feature pipeline, copies unlocks for subclass selection, and increments the class hit die total by 1 preserving `used`. Multiclass characters are unsupported; reject if there is not exactly one class entry.
- Extra Feats manager lives in the Extras tab for every character: browse `XPHB_FEATS` grouped by category, add/remove any feat freely with **no prerequisite checks**, and collect ability choices when `metadata.ability` requires them; reuse existing pure `addFeat`/`removeFeat` and their base-stat adjustments. Feats with `metadata.repeatable === true` (for example `Ability Score Improvement`, `Magic Initiate`, `Skilled`) can be added multiple times; each copy is stored under a unique key in `Character.feats` (`"Name"`, `"Name (2)"`, `"Name (3)"`, …) while retaining `feature.name = "Name"`. Non-repeatable duplicates error cleanly. The UI lists owned feat instances by key, and removal passes the exact key so removing one copy restores only that copy's ability increases. Feats without metadata (including the mock Rogue's custom `Lucky`) are treated as non-repeatable and remain displayable/removable even though Lucky is not in `XPHB_FEATS`.
- CON changes from ASI/Extra Feats follow 5e: when adding a feat increases the CON modifier by `d`, add `d × level` to both max and current HP; when removing a feat decreases the CON modifier by `d`, subtract `d × level` from max HP (minimum 1) and current HP (minimum 0, clamped to max). Apply this for Extra Feats at the character's current level; in level-up, use the new total level after the feat is added. Implement this in the shared feat helpers/command layer so both entry points are consistent; keep other ability increases stat-only.

### Sheet fields, alignment, currency, tabs

- Save the approved editable fields via commands: name, player name, alignment (using a 3x3 grid built from existing `ALIGNMENTS` in order LG/NG/CG/LN/TN/CN/LE/NE/CE), experience points, max HP, temporary HP, current HP, hit dice total/used, death saves, currency, personality traits, ideals, bonds, flaws (textareas map to/from `string[]`), and notes (`notes?: string` added to `Character`). Text inputs use local draft state and commit on blur/Enter to avoid a storage write per keystroke.
- `playerName` remains editable; class/level, race, and background are displayed read-only (race/background carry features). Remove or hide Faction and DCI inputs because `Character` has no such fields.
- Currency tracker in the Inventory tab for platinum, gold, electrum, silver, copper (nonnegative integers).
- Background tab renders the stored background name/source, skill/tool/language proficiencies, gold, and background feature descriptions. Notes tab edits `notes` as plain text. Extras holds the Extra Feats manager.
- Character creation now applies background skill proficiencies (setting skill to proficient if not already proficient/expertise) before Expertise validation, and copies background `features` plus `feat` into `backgroundFeatures` as cloned owned copies (matching what the private mock builder does). Do not modify the private mock builder. Background tool/language/gold data remains available on the background object; scope only explicitly approved skills and feature application plus currency tracking/editing (no automatic gold credit unless trivial and tested, since background gold is part of created character? Decision: keep currency zero at creation as today, unless builder applies background gold? Existing createCharacter sets all currency zero and mockBuilder likely does too; keep zero to avoid changing creation behavior).
- Stats editing on the sheet is not added; current StatBox remains presentational. Existing Inspiration display remains as-is unless wired to a command if it already has a control; do not invent new stat mechanics.

## Architecture

### Core modules (framework-free)

- `src/types/characterRecord.ts` (or `storage.ts`):
  - `CharacterRecord { id, ownerId, schemaVersion, revision, character, createdAt, updatedAt }`
  - `CharacterSummary { id, name, className, subclass?, level, updatedAt }`
  - `CharacterCommand` discriminated union and payload types.
  - `DEV_USER_ID = "00000000-0000-0000-0000-000000000001"` (placeholder identity).
- `src/types/character.ts`: add `notes?: string`. `src/types/feature.ts`: add `usedThisTurn?: boolean`.
- `src/utils/characterCodec.ts`: tagged JSON encode/decode for `Set` and `Map` (and recursively nested values/keys, `undefined` omitted), escaping objects with own `$type`; decoder throws on unknown malformed tags/cycles. Format aligned with future storage spec. Also encode/decode records/storage document.
- `src/utils/characterMigrations.ts` (or in codec): `CURRENT_SCHEMA_VERSION = 1` and pure sequential migration lookup; reject unknown/newer/future versions with clear errors.
- `src/utils/characterCommands.ts`: pure `applyCharacterCommand(character, command): Character` (throws a typed `CharacterCommandError` with code/message on invalid input; never mutates input). Commands needed (names can be adjusted by planner if semantics are kept):
  - profile/text: set profile fields (name, playerName, alignment validated against `ALIGNMENTS`, XP nonnegative integer, personality/ideals/bonds/flaws string arrays, notes); set hit point values (current/max/temp validated; max >= 1, clamp current when max lowered, values integers ≥0); damage/heal helper command or HP adjustment covering temp-first damage/heal up to max; set hit dice total/used (used clamped 0..total, integer); set death saves; set currency nonnegative integers.
  - inventory: add item (clone, merge stackable numeric quantity by name or use safe unique key), set quantity, delete item, toggle equip (armor logic: unequip other armor excluding shields, set `armor`; unequip clears `armor` when matching), preserving current UI behavior; add custom item uses same command.
  - spells/features: cast spell (wrap pure `castSpell`), restore leveled slot, restore pact slot, consume/increment/recharge charge, toggle `usedThisTurn`, add/remove extra feat (wrap pure feat helpers).
  - rests: take short rest / long rest.
  - level-up: one command carrying validated decisions (HP mode/roll, subclass?, feat/ASI choice and picks, expertise picks?, spell selections?) and implementing the pipeline above.
- `src/utils/dice.ts` + `src/utils/rolls.ts`: RNG type, roll dice, d20 roll helpers for skills/saves/weapons/spells/features with injected RNG; Reliable Talent, Slippery Mind, message/result shape for the roll log. Weapon damage bonus helper mirrors `calculateAttackBonus` ability selection (finesse/ranged/melee, fixedValue, modifiers) and is unit tested.
- `src/utils/rest.ts`: full 5e `takeShortRest(character)` / `takeLongRest(character)` moving/restructuring existing spell rest helpers from `spell.ts`; updates are pure deep copies (features, hit dice, death saves, spellcasting). Keep `spell.ts` exports needed by existing code/tests updated and add tests; avoid accidental in-place mutation. Use key-aware feature map updates.
- `src/utils/feature.ts`: replace store-coupled `saveFeature`/`consumeCharge`/`incrementCharge`/`recharge` with pure functions returning a new Character (e.g., `updateFeatureCharge(character, featureKey/name, patch)` or key-aware helper); keep `getAllFeatures` pure. Existing components move to commands/provider dispatch. `src/constants/featureSources.ts`: add key-aware feature update helper or fix lookup so suffixed catalog keys work; preserve later-source precedence.
- `src/utils/feats.ts`: extend `addFeat` to accept repeatable feat copies with unique keys and adjust HP for CON modifier changes; update `removeFeat` to take the owned feat key and reverse that instance's stat/HP changes. Add unit tests; Extra Feats/level-up call pure functions behind commands. `src/utils/createCharacter.ts`: apply background skills/features; extract/reuse hit-die lookup for level-up; maybe export `calculateHitPoints` pieces? Keep existing behaviour otherwise.
- `src/constants/classData.ts`: allow feature overrides beyond `type` where needed (e.g. `charges`/`recharge` for Stroke of Luck). Optionally centralize hit die table here or in a small shared class helper for creation + level-up; keep Rogue/Sorcerer/etc creation behavior unchanged.

### Storage layer

- `src/storage/characterRepository.ts`: `CharacterRepository` async interface:
  - `listForUser(actorId): Promise<CharacterSummary[]>`
  - `get(actorId, id): Promise<CharacterRecord | null>`
  - `create(actorId, character): Promise<CharacterRecord>`
  - `applyCommand(actorId, id, command): Promise<CharacterRecord>`
  - `delete(actorId, id): Promise<void>`
  Owner checks return null/reject cleanly; reject invalid ids/commands with `CharacterCommandError` or clear `Error`.
- `src/storage/localCharacterRepository.ts`: browser adapter using injected `Storage` (default `window.localStorage` at call time, never module top-level), key e.g. `my-tabletop-rpg:characters:v1`, JSON codec encode/decode, schema migration on read, revision increment, timestamps (injectable clock/id generator for tests), list summaries sorted updatedAt desc. Corrupt stored data should throw a clear error shown in UI; never silently reset/overwrite. Storage quota/write errors propagate. Per-record storage or one map key both acceptable; choose one, document, and test. Local storage is a temporary adapter and not canonical for future mobile.
- `src/storage/memoryCharacterRepository.ts`: same interface for mocks and tests, seeded/cloned from a character. Also use for pure repository tests.
- `src/storage/index.ts`: client-side factory `getWebCharacterRepository()` / helpers (single instance per browser page). Ensure no storage access during SSR. `createCharacter` page and `/characters`/`/character/[id]` use this factory. No React/Zustand in storage/core modules.

### Web session integration

- `src/components/CharacterSessionProvider.tsx` (client): receives initial `CharacterRecord` (or seed character for mocks), repository, actor id. On mount/seed sets Zustand `character` from record; exposes `dispatchCommand(command)` that serializes commands in order through a promise queue, calls `repository.applyCommand`, then updates store with returned `character`; exposes loading/error state and roll log + `logRoll(result)`. On errors keep prior character, surface readable error (toast/inline banner), allow retry. No component calls `updateCharacterField`/`levelUpCharacter`/`setCharacter` directly for gameplay mutations. Keep `CharacterStore.character` as read model; remove or stop using old mutation helpers/rest helpers/feat store wrappers.
- `DnDCharacterStatsSheet` takes initial data via provider rather than prop-syncing store; mocks page and character page both wrap it. Keep existing layout/visual style; add `"use client"` where hooks require it. Add always-visible rest toolbar/buttons and roll log panel/modal. Accessibility: real buttons, labels, keyboard-operable alignment grid and dialogs, focus-visible/disabled states, no clickable divs without button semantics.
- Pages: rewrite root `/` login placeholder; add `/characters/page.tsx`; add `/character/[id]/page.tsx`; update `/create/page.tsx` submit flow; update `/mock/[slug]/page.tsx` provider seed. Keep mock switch dropdown working; switching slug remounts/reseeds memory repository.
- Components updates:
  - `newCharSheet.tsx`: controlled saved inputs/drafts + commands; 3x3 alignment grid; lock race/background/class-level/level; wire max/temp HP, XP, personality/ideals/bonds/flaws, name/playerName; damage/heal controls; add roll buttons to skills/saves via session roll helpers; keep current HP/hit dice/death save editing via commands. Stats box stays presentational.
  - `mainBox.tsx`: real Background/Notes tabs, Extras with Extra Feats manager; rest buttons in toolbar outside tabs; level-up button/dialog.
  - `actionBox.tsx`: add roll buttons/use controls for weapons, features (Sneak Attack damage/used toggle, feature damage), spells (attack/damage using spell scaling data); show current feature charge/use where relevant; keep focus item click behavior.
  - `spellBox.tsx`: remove early-return-hidden rest buttons (rest moved out); cast attempts dispatch via provider commands; slot restores via commands; show roll buttons for spell attacks/damage if present; no-spell characters still see normal sheet and rest toolbar. Keep existing visuals for spell cards.
  - `inventoryBox.tsx`: dispatch add/remove/qty/equip commands; currency panel; keep modals/custom item forms; avoid overwriting existing stacked item keys.
  - `characterFeatureBox.tsx`: level-filtered unlocked features, clickable; `FeatureCard.tsx`: dispatch charge use/restore/recharge, Sneak Attack used-this-turn toggle, damage/roll helper buttons, missing chargesUsed treated as 0, read-only description/selection.
  - New UI components: AlignmentGrid, CurrencyPanel, RollLog, SheetToolbar (rests/level-up/roll log trigger), LevelUpDialog, FeatManager/ExtraFeats, maybe BackgroundTab/NotesTab inline in mainBox. Keep new components in existing style, no new UI library.
- External page state: direct URL `/character/[id]` with unknown id => friendly not found screen. `/characters` handles localStorage unavailable/quota errors with message; create failure stays on form with error.

## Persistence codec details and compatibility

- Tagged JSON format follows `docs/superpowers/specs/2026-12-28-storage-architecture-design.md`: `Set` -> `{"$type":"Set","values":[...]}`, `Map` -> `{"$type":"Map","entries":[[k,v],...]}`; escape any user object that already has `$type` as an own key; decode recursively; reject malformed tags/missing arrays/unknown tags. Character fields with undefined are omitted. `Date` not currently in Character; no need to support beyond clear error if encountered.
- Record envelope stored with `schemaVersion`; future migrations are an array of pure `(doc) => doc` steps keyed by version and run sequentially. Current version is 1; unknown/newer versions throw a visible error rather than corrupting data.
- Mock records are not persisted. Local records are per browser/device; later backend addition will require one-time import/migration. Concurrency across tabs not solved in this phase (last write wins); document as shortcut/risk if needed.

## Testing and verification

Add Vitest tests (node) for all new non-trivial pure logic:

- Codec/migrations: Set/Map round trip nested inside items/feature selection, escaped `$type`, undefined omitted, malformed/unknown tag errors, unsupported/unknown schema version errors, migration sequencing.
- Repository: memory repository and local repository with injected fake Storage/clock/ids — create/get/list/delete/owner checks, applyCommand persists codec-safe data, increments revision/updatedAt, unknown ids/error propagation, corrupt storage surfaces error, list order; commands must not mutate stored input objects.
- Commands: profile/alignment validation, notes/text arrays, HP damage temp-first/heal clamp/max change clamp, death saves, hit dice bounds, currency; item add/qty/equip armor swap/remove; feature charge use/restore/recharge, usedThisTurn; cast/restore spells; short/long rest outcomes including feature recharge types, long-rest hit die recovery of half total rounded down minimum 1 capped at spent (e.g. level 5 with 2 spent recovers 2), death/temp/HP/usedThisTurn resets; extra feats add/remove with ability choices and no prereq check, repeated repeatable feats keyed uniquely, CON increase/decrease HP retroactive math at current/level-up total level, non-repeatable duplicate error; level-up cases (Rogue 2→3 subclass required/unlocked features, 3→4 HP average/rolled plus ASI/feat with CON HP adjustment, 5→6 Expertise validation, 20 cap, Sorcerer slot table & spell pick pool), error atomicity (invalid command leaves prior character unchanged).
- Creation/background: background skills applied and don't overwrite expertise, background features cloned into `backgroundFeatures`, Custom background unaffected, existing creation tests still pass.
- Dice/rolls with deterministic injected RNG: nat 1/20 flags, Reliable Talent only when feature unlocked and skill proficient/expertise, Slippery Mind Wis save proficiency/display/roll, weapon damage ability rules/finesse/ranged/fixed bonus, Lucky extra d20 spend/higher/take max with charge decrement, feature/spell damage dice counts.
- Update existing `test/spell.test.ts` for rest functions moved/extended and new `test/rest.test.ts`; keep existing featureScaling/featureUnlocks/modifiers/skills/character tests passing. Add `test/feats.test.ts` for `addFeat/removeFeat` as early coverage.
- Manual/build verification: `npm test`, `npm run lint`, `npx tsc --noEmit` (only known `src/private-assets/scripts/*` errors allowed), and `npm run build`. Smoke check main flows: create Rogue → reload `/character/[id]` → skill roll → damage/heal → Short Rest resets Short charge only → Long Rest resets HP/hit dice/charges → level to 4 (HP + ASI/feat) → Extra Feats add/remove → mock Rogue Lucky charge survives refresh? (mocks reset; within session works) → mock page reset on revisit. No component test framework exists; keep UI changes simple and verify in browser if runnable.

## What is left to the builder

- Choose exact command names/payload shapes consistent with the list above and keep all mutations semantic.
- Decide local storage layout (single key map vs per-record keys) within adapter contract; choose testable injection points.
- Split files/components sensibly without adding abstractions or libraries; keep UI consistent with current Tailwind/DaisyUI styling.
- Resolve small details not fixed above (e.g., exact error banner wording, whether to add full 12-class hit die map or keep existing `DEFAULT_HIT_DIE` values, how Extra Feats tab is organized) as long as behavior matches this design.
- Verify Sorcerer spell-pick UI behavior described above; no higher-level spell pool or per-level known-count data exists.
- Document any new architectural conventions in `DESIGN.md` and shortcut limits (local-only storage, no cross-tab concurrency, single-class scaling, description-only features) as implementation comments/notes.
