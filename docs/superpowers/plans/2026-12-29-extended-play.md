# Extended Play Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the sheet playable across a real session with local persistence, 5e rests, a dice/roll helper log, guided level-up, Extra Feats, and editable sheet/currency/background/notes content.

**Architecture:** Add a framework-free core (`types`, `utils`, `storage`) with tagged JSON serialization, pure semantic command reducers, and an async `CharacterRepository` (localStorage adapter now, memory adapter for mocks/tests). Web pages/session provider dispatch commands and render a store read model; future mobile can reuse the core. Keep `/mock/[slug]` on an ephemeral memory repository.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Zustand, Tailwind/DaisyUI, Vitest (node).

**Spec:** `docs/superpowers/specs/2026-12-29-extended-play-design.md`

## Global Constraints

- Core modules (`src/types`, `src/utils`, `src/constants` additions, `src/storage`) must not import React, Next, Zustand, `window`, or `document`. Only the web adapter touches `localStorage`.
- `src/private-assets` is read-only; never move app logic there or hand-edit generated files.
- No backend/API/Postgres/Drizzle/sessions/OAuth/cookies, no multiclass, no combat turn/enemy tracker, no prerendering storage.
- Use `CURRENT_SCHEMA_VERSION = 1`, `DEV_USER_ID = "00000000-0000-0000-0000-000000000001"`, tagged `Set`/`Map` codec. Components never call storage directly; no generic whole-character save command.
- Add/extend Vitest tests under `test/` for every pure rule/storage change. Run `npm test`, `npm run lint`, `npm run build`; `npx tsc --noEmit` may report only existing `src/private-assets/scripts/*` errors.
- Add `shortcut:` comments for known limits (device-local storage, last-write-wins across tabs, single-class scaling, `chargesFrom` unsupported).
- Commit each task separately with only that task's files.

## Review Focus

1. Characters containing `Set`/`Map` values survive repository round trips without becoming `{}` — codec round-trip and local repository tests.
2. Corrupt/unknown-version stored data surfaces a clear error and is never silently overwritten — repository tests.
3. Rest boundary rules: short rest does not heal/reset HP, hit dice, long/dawn/other charges; long rest recovers half *total* Hit Dice rounded down minimum 1 capped at spent — rest tests.
4. Owned feature keys with suffixes (`Expertise (Level 6)`, `Ability Score Improvement (Level 8)`) update/reset the exact entry — feature/rest tests.
5. Repeated repeatable feats, CON-driven HP adjustment/reversal, and level-up order (pre-feat CON hit-die gain, then CON HP across new level) — feats/levelUp tests.

---

### Task 1: Core document types, command types, and tagged codec

**Files:**
- Create: `src/types/characterRecord.ts`, `src/types/commands.ts`, `src/types/levelUp.ts`, `src/utils/characterCodec.ts`, `test/characterCodec.test.ts`
- Modify: `src/types/character.ts` (add `notes?: string`), `src/types/feature.ts` (add `usedThisTurn?: boolean`)

**Interfaces:**
- Consumes: existing `Character`, `Feature`, `Item`, `SkillName`, `AbilityKey` types.
- Produces: `CURRENT_SCHEMA_VERSION`, `DEV_USER_ID`, `CharacterRecord { id; ownerId; schemaVersion; revision; character; createdAt; updatedAt }`, `CharacterSummary { id; name; className; subclass?; level; updatedAt }`.
- `CharacterCommand` union in `src/types/commands.ts`:
  - `{type:"setProfile"; name?:string; playerName?:string; alignment?:string; experiencePoints?:number}`
  - `{type:"setHitPoints"; current?:number; max?:number; temporary?:number}`
  - `{type:"damage"; amount:number}` / `{type:"heal"; amount:number}`
  - `{type:"setHitDice"; diceType:string; total?:number; used?:number}`
  - `{type:"setDeathSaves"; successes?:number; failures?:number; isStabilized?:boolean}`
  - `{type:"setCurrency"; currency:Partial<Record<"copper"|"silver"|"gold"|"platinum"|"electrum", number>>}`
  - `{type:"setTextField"; field:"personalityTraits"|"ideals"|"bonds"|"flaws"; value:string[]}`
  - `{type:"setNotes"; notes:string}`
  - `{type:"addItem"; name:string; item:Item}`, `{type:"updateItemQuantity"; key:string; quantity:number}`, `{type:"removeItem"; key:string}`, `{type:"setItemEquipped"; key:string; equipped:boolean}`
  - `{type:"addFeat"; featName:string; abilityPicks?:Partial<Record<AbilityKey, number>>}`, `{type:"removeFeat"; featKey:string}`
  - `{type:"useFeatureCharge"; featureKey:string}`, `{type:"restoreFeatureCharge"; featureKey:string}`, `{type:"rechargeFeature"; featureKey:string}`, `{type:"setFeatureUsedThisTurn"; featureKey:string; usedThisTurn:boolean}`
  - `{type:"castSpell"; method:"slots"|"pact"|"free"; spellName:string; castLevel:number}`, `{type:"restoreSpellSlot"; slotLevel:number}`, `{type:"restorePactSpellSlot"}`
  - `{type:"shortRest"}`, `{type:"longRest"}`, `{type:"levelUp"; decisions:LevelUpDecisions}`
- `LevelUpDecisions` in `src/types/levelUp.ts`: `{ hp: {mode:"average"} | {mode:"rolled"; dieRoll:number}; subclass?:string; asiOrFeat?:{featName:string; abilityPicks?:Partial<Record<AbilityKey, number>>}; expertise?:string[]; spells?:{cantrips:string[]; leveled:string[]} }`.
- Codec exports: `encodeTaggedJson(value: unknown): string`, `decodeTaggedJson(json: string): unknown`, `migrateCharacterDocument(document: unknown, fromVersion: number): unknown`.

- [ ] **Step 1: Write failing codec test** in `test/characterCodec.test.ts` covering: `Set`/`Map` nested in objects round trip to real `Set`/`Map`; object with own `$type` escapes/rehydrates unchanged; `undefined` properties omitted; malformed JSON/unknown `$type`/missing arrays throw; `migrateCharacterDocument({x:1}, 1)` returns the document; unsupported/newer version throws.
- [ ] **Step 2: Run** `npx vitest run test/characterCodec.test.ts` — expect missing-module failure.
- [ ] **Step 3: Implement types and codec.** Format: `Set` -> `{"$type":"Set","values":[...]}`, `Map` -> `{"$type":"Map","entries":[[k,v],...]}`; escape any object with own `$type` as `{"$type":"Escaped","value":...}`; decode recursively; no cycle support needed beyond throwing on cycles. Add optional fields to `Character`/`Feature`.
- [ ] **Step 4: Run** `npx vitest run test/characterCodec.test.ts` and `npx tsc --noEmit` (expect tests/app clean, known private-scripts errors only).
- [ ] **Step 5: Commit** `git add src/types/characterRecord.ts src/types/commands.ts src/types/levelUp.ts src/types/character.ts src/types/feature.ts src/utils/characterCodec.ts test/characterCodec.test.ts` then `git commit -m "add character record types and tagged codec"`.

### Task 2: Pure command reducer — profile, HP, text, currency, hit dice, death saves

**Files:**
- Create: `src/utils/characterCommands.ts`, `test/characterCommands.test.ts`

**Interfaces:**
- `export class CharacterCommandError extends Error { code: string }`
- `export function applyCharacterCommand(character: Character, command: CharacterCommand): Character` — pure, throws `CharacterCommandError` on invalid input.

- [ ] **Step 1: Write failing tests** in `test/characterCommands.test.ts`: `setNotes`; `setProfile` updates name/playerName/alignment/XP and rejects invalid alignment or negative/non-integer XP; `setHitPoints` validates integer nonnegative current/temp and max≥1, clamps current when max lowered; `damage` reduces temp HP first then current (floor 0); `heal` caps current at max and leaves temp untouched; `setHitDice` validates 0≤used≤total; `setDeathSaves` bounds 0..3 and updates stabilized; `setCurrency` nonnegative integers; `setTextField` stores arrays; original character object and nested fields are never mutated (deep-compare snapshot).
- [ ] **Step 2: Run** `npx vitest run test/characterCommands.test.ts` — expect fail.
- [ ] **Step 3: Implement** dispatch switch for these commands; unknown/unimplemented command types throw `CharacterCommandError("UNSUPPORTED_COMMAND", ...)` until later tasks extend reducer. Clone character and nested slices before changing.
- [ ] **Step 4: Run tests + tsc.** Commit.

### Task 3: Repository adapters (moved after reducer so adapters use real `applyCharacterCommand`)

**Files:**
- Create: `src/storage/characterRepository.ts`, `src/storage/memoryCharacterRepository.ts`, `src/storage/localCharacterRepository.ts`, `src/storage/index.ts`, `test/characterRepository.test.ts`

**Interfaces:** same `CharacterRepository`, `LocalCharacterRepository`, `MemoryCharacterRepository`, `getWebCharacterRepository`.

- [ ] **Step 1: Write failing tests** with fake Storage + deterministic ids/clock: create/get/list sorted summaries/delete, owner scoping, `applyCommand({type:"setNotes", notes:"hi"})` persists and increments revision/updatedAt, corrupt JSON / bad record shape / unknown newer `schemaVersion` rejects and does not overwrite raw storage, list on empty storage returns `[]`, memory adapter clones. Assert Sets/Maps in character survive create/get/applyCommand (e.g. proficiencies/feature selection).
- [ ] **Step 2–4:** Implement adapters using `encodeTaggedJson`/`decodeTaggedJson`, `migrateCharacterDocument`, `applyCharacterCommand`; test, run tsc, commit (`add repository adapters`).

### Task 4: Inventory and equipment commands

**Files:**
- Modify: `src/utils/characterCommands.ts`, `test/characterCommands.test.ts`

**Interfaces:** commands `addItem`, `updateItemQuantity`, `removeItem`, `setItemEquipped` using existing `Items.Item` shapes and armor rule (`"armorClass" in item && "type" in item && item.type !== "shield"`).

- [ ] **Step 1: Add failing tests:** add item clones and stores under provided name; adding same-key stackable numeric quantity merges quantity (or uses unique suffixed key if non-stackable/existing non-numeric — assert deterministic key); update quantity validates integer ≥1; remove deletes key/throws key missing? (choose preserve idempotent/no-op or error—pick error on unknown key with code `ITEM_NOT_FOUND`); equipping armor sets `equipped:true`, `armor` copy, unequips all other armor excluding shields; unequipping armor clears `armor` when it matches; non-armor toggles; original immutable.
- [ ] **Step 2: Run failing test**; **Step 3: implement**; **Step 4: run tests/tsc**; **Step 5: commit** `add inventory commands`.

### Task 5: Repeatable feats, CON HP adjustment, and feat commands

**Files:**
- Modify: `src/utils/feats.ts`, `src/utils/characterCommands.ts`, `test/feats.test.ts`, `test/characterCommands.test.ts`

**Interfaces:**
- `addFeat(character, featName, abilityPicks?)` keeps signature; repeatable when `metadata.repeatable === true`, assigning first free key `featName`, `featName (2)`, … while `feature.name` stays `featName`; rejects duplicates when not repeatable (search existing instances by `feature.name`). Ability pick validation unchanged; CON modifier change adjusts HP by `deltaModifier * character.level` (max min 1, current clamped 0..max).
- `removeFeat(character, featKey)` removes exact key, subtracts that instance's `appliedAbilityIncreases`, and reverses CON HP delta by subtracting `deltaModifier * character.level` (clamped same).
- Commands `{type:"addFeat"}` / `{type:"removeFeat"}` wrap these; invalid assumptions throw `CharacterCommandError`.

- [ ] **Step 1: Write failing tests** in `test/feats.test.ts`: add `Ability Score Improvement` with `{dexterity:2}`; add again gets key `"Ability Score Improvement (2)"`; non-repeatable duplicate (e.g. `Alert`) throws; ability pick mismatch/over-20 throws; remove second copy restores only its stat increases; CON feat at level 4 with CON 10->12 adds 4 max/current HP and removal reverses (clamp current to max if needed); non-CON feat does not change HP; command wrapper adds/removes and original immutable.
- [ ] **Step 2–4:** TDD implement/run `npx vitest run test/feats.test.ts test/characterCommands.test.ts` + tsc.
- [ ] **Step 5: Commit** `support repeatable feats and con hp`.

### Task 6: Feature updates, key-aware sources, feature and spell commands

**Files:**
- Modify: `src/utils/feature.ts`, `src/constants/featureSources.ts`, `src/utils/characterCommands.ts`, `test/featureCommands.test.ts`, `test/characterCommands.test.ts`

**Interfaces:**
- `src/utils/feature.ts` new pure exports: `useFeatureCharge(character, featureKey): Character`, `restoreFeatureCharge(character, featureKey): Character`, `rechargeFeature(character, featureKey): Character`, `setFeatureUsedThisTurn(character, featureKey, usedThisTurn): Character`, `updateOwnedFeature(character, featureKey, updater:(feature:Feature)=>Feature): Character`. Treat missing `chargesUsed` as 0; use throws if no charges or already full; restore throws/no-ops at 0 (choose no-op returning clone? pick throw only invalid key, clamp at 0); key search: `race.features`, `character.features`, `backgroundFeatures`, `feats`, equipment item `grantsFeatures` (preserve exact map/key; clone nested maps). Keep existing store-coupled wrappers temporarily until Task 13 removes them.
- Commands: `useFeatureCharge`, `restoreFeatureCharge`, `rechargeFeature`, `setFeatureUsedThisTurn`; `{type:"castSpell"}` wraps `castSpell` (null -> error `SPELL_CAST_FAILED`), `restoreSpellSlot`, `restorePactSpellSlot` wrap existing spell helpers.
- Fix `updateFeatureInSources` or add a key-aware helper for suffixed catalog keys (`Expertise (Level 6)`, `Ability Score Improvement (Level 8)`).

- [ ] **Step 1: Write failing tests** in `test/featureCommands.test.ts` and command tests: charge use increments `chargesUsed` (missing starts 0), rejects over-max/no-charges, restore floors at 0, recharge sets 0; `usedThisTurn` set true/false; updating a suffixed class feature key `"Expertise (Level 6)"` modifies that exact key and preserves its catalog key; updating feat/background/race/item feature works; every helper returns a new object with no input mutation; cast spell decrements slot via existing rules, invalid spell returns command error and original unchanged; restore slot/pact slot; original spellcasting not mutated.
- [ ] **Step 2–4:** TDD implement/run tests + tsc.
- [ ] **Step 5: Commit** `add pure feature updates and spell commands`.

### Task 7: 5e rest rules and commands

**Files:**
- Create: `src/utils/rest.ts`, `test/rest.test.ts`
- Modify: `src/utils/spell.ts` (move/remove `takeShortRest`/`takeLongRest` or keep spell-reset helper), `src/utils/characterCommands.ts`, `src/components/charBox/spellBox.tsx` (update import path for rest functions only), `test/spell.test.ts`

**Interfaces:**
- `takeShortRest(character: Character): Character`, `takeLongRest(character: Character): Character` exported from `src/utils/rest.ts`; commands `{type:"shortRest"}` / `{type:"longRest"}` wrap them.
- Short: reset owned features with `recharge === "Short"` (all sources incl. suffixed keys/feats), reset spellcasting via existing short-rest logic (pact slots + `shortRest` free casts only), clear `usedThisTurn`; do not change HP, hit dice, death saves, temp HP, or leveled slots.
- Long: `hitPoints.current = hitPoints.max`, `temporary = 0`, death saves 0/0/false, recover spent hit dice up to `min(used, max(1, Math.floor(total/2)))` per single hit-die entry, reset owned features with recharge `"Short"|"Long"|"Dawn"` (leave `"Other"`/undefined/charge-less untouched), reset spell resources via existing long-rest logic (all free casts except `"other"`, all leveled slots, pact slots), clear `usedThisTurn`. All pure copies.

- [ ] **Step 1: Write failing tests** in `test/rest.test.ts` (fixtures with level 5 `hitDice.d8 {total:5, used:2}`, features with each recharge type, slots/free casts, death saves, temp HP, `usedThisTurn`). Assert exact short/long outcomes; half-total rule: level 5 `used:2` -> `used:0`, `used:4` -> `used:2`, `total:2 used:2` -> recover 1; original deep-equal snapshot unchanged.
- [ ] **Step 2–4:** Move spell-rest functions; update imports/tests; implement rest commands; run `npx vitest run test/rest.test.ts test/spell.test.ts test/characterCommands.test.ts`.
- [ ] **Step 5: Commit** `add 5e rest rules`.

### Task 8: Dice and roll helpers

**Files:**
- Create: `src/utils/dice.ts`, `src/utils/rolls.ts`, `test/dice.test.ts`, `test/rolls.test.ts`
- Modify: `src/utils/character.ts` (add `calculateWeaponDamageBonus`), `src/utils/savingThrows.ts` (export/use `isSavingThrowProficient`), `src/utils/characterCommands.ts`? (no); `src/utils/skills.ts` unchanged.

**Interfaces:**
- `type Rng = () => number`; `rollDie(sides, rng=Math.random): number`; `rollDice(count, sides, rng=Math.random): number[]` (validate integers, `rng` result 0..1; sides≥1).
- `RollResult { kind:"d20"|"damage"|"feature"; label:string; dice:number[]; modifier:number; total:number; natural?:number; flags:string[] }`.
- `rolls.ts`: `rollSkillCheck(character, skill, rng?)`, `rollSavingThrow(character, stat, rng?)`, `rollAttack(character, weapon, rng?)`, `rollWeaponDamage(character, weapon, rng?)`, `rollFeatureDamage(feature, rng?)`, `rollSpellAttack(character, spellName, rng?)`, `rollSpellDamage(character, spellName, castLevel, rng?)`, `applyLucky(original, rng?)`.
- `calculateWeaponDamageBonus(weapon, character): number` mirrors attack ability choice (finesse ranged/melee etc.) and `damage.fixedValue ?? 0`.
- Reliable Talent: if unlocked feature named `Reliable Talent` exists and skill proficiency is `"proficient"`/`"expertise"`, a d20 under 10 counts as 10; result flags include `"Reliable Talent"`.
- Slippery Mind: `isSavingThrowProficient(character, stat)` returns true for proficient saves and for Wisdom when unlocked feature `Slippery Mind` exists; `calculateSavingThrow` uses it; roll flags include `"Slippery Mind"` when applicable.
- `applyLucky(original, rng?)`: requires `original.natural !== undefined`; rolls one extra d20, uses the higher effective die (respecting Reliable Talent flag if present), returns new result with both dice, flag `"Lucky"`, updated total/natural. Does not mutate character (UI spends charge separately).

- [ ] **Step 1: Write failing tests** with deterministic RNG sequences: die boundary values; d20 nat 1/20 flags; Reliable Talent only for proficient/expertise skills when feature present; Slippery Mind Wisdom save modifier/display/roll; weapon damage bonus STR/finesse/ranged/fixed; spell attack/save using existing helpers and damage dice; feature damage dice; Lucky picks higher and logs both; original input immutable.
- [ ] **Step 2–4:** TDD implement/run `npx vitest run test/dice.test.ts test/rolls.test.ts` + existing character/skills tests + tsc.
- [ ] **Step 5: Commit** `add dice and roll helpers`.

### Task 9: Background creation application, class rules, Stroke of Luck override

**Files:**
- Create: `src/utils/classRules.ts`, `test/backgroundCreation.test.ts`
- Modify: `src/utils/createCharacter.ts`, `src/constants/classData.ts`, `test/character.test.ts` if needed

**Interfaces:**
- `getClassHitDie(className: string): number` in `classRules.ts`; move current `DEFAULT_HIT_DIE` map there (same values: Rogue 8, Sorcerer 6, Warlock 8, Fighter 10; fallback 8).
- `createCharacter` applies background skills after class skills (only set `proficient` where current skill is not already proficient/expertise, so existing expertise retained), then Expertise validation so background-granted skills qualify; copies cloned `background.features` + `background.feat` into `backgroundFeatures` (key by feature.name; preserve mock-builder compatibility).
- Extend `CLASS_FEATURE_OVERRIDES` to allow `Pick<Feature,"type"|"charges"|"recharge">`; add Rogue `"Stroke of Luck": { type: featureType.Other? keep existing type if not set, charges: 1, recharge: rechargeType.Short }` (use existing type if present; only override charges/recharge).

- [ ] **Step 1: Write failing tests** in `test/backgroundCreation.test.ts`: creating with a generated PHB background (e.g. Acolyte) marks its skills proficient, sets `backgroundFeatures` with cloned feature(s) matching `background.feat`/`features` names, mutating created background feature does not mutate catalog/background object; Custom background unchanged; Rogue Expertise on a background skill passes validation; `getClassHitDie("Rogue")=8`, `"Wizard"` falls back 8 (preserve current behavior); `CLASS_FEATURE_MAP.Rogue["Stroke of Luck"]` has charges 1/recharge Short. Existing character tests still pass.
- [ ] **Step 2–4:** TDD implement/run `npx vitest run test/backgroundCreation.test.ts test/character.test.ts` + tsc.
- [ ] **Step 5: Commit** `apply background creation data and class overrides`.

### Task 10: Guided level-up pure logic and command

**Files:**
- Modify: `src/types/levelUp.ts` (requirements types if needed), `src/utils/characterCommands.ts`, `test/levelUp.test.ts`
- Create: `src/utils/levelUp.ts` (if not already created in Task 1; Task 1 only needs decision types, so create logic here)

**Interfaces:**
- `LevelUpRequirements { nextLevel; hitDie; subclassOptions: string[]; requiresAsiOrFeat: boolean; expertiseRequired: boolean; expertiseCandidates: string[]; upcomingFeatureNames: string[]; spellPool?: {cantrips: Record<string,Spell>; leveled: Record<string,Spell>; currentCantrips: string[]; currentLeveled: string[]} }`
- `getLevelUpRequirements(character: Character): LevelUpRequirements` — rejects level≥20 or `classes.length !== 1`; determines subclass options from `SUBCLASS_FEATURE_MAP`, ASI from newly unlocking class feature named `"Ability Score Improvement"`, Expertise from new `"Expertise"` feature key, Sorcerer spell pool from `SORCERER_PHB_CANTRIPS`/`SORCERER_PHB_LEVEL_1_SPELLS`; expertise candidates = proficient (not expertise) skills + proficient tools not already in any Expertise selection.
- `applyLevelUp(character: Character, decisions: LevelUpDecisions): Character` — safe pipeline; throws `CharacterCommandError` with useful messages. Order: validate class/level -> subclass choice if needed (validated, set on class entry) -> increment class & character level -> pre-feat CON hit-die HP gain (average or rolled validated 1..hitDie, min 1) added to max and current -> increment `d${hitDie}` total preserving used -> copy unlocked class/subclass features via `copyUnlockedClassFeatures` -> require/apply ASI-or-feat via `addFeat` (now at new level; CON HP feedback works) -> if Expertise required, require exactly 2 distinct candidates, mark skills expertise and store `Set` selection on new Expertise feature -> for Sorcerer update leveled slot maxima from `SORCERER_SLOTS_BY_LEVEL[nextLevel]` preserving used counts, preserve existing spell entries/freeCasts when unchanged, and apply `decisions.spells` as full validated selection from the existing Sorcerer pool (new entries from `createSorcererSpellcasting`); other classes reject `decisions.spells`. Race features already live on `character.race`; no copy needed.
- Command `{type:"levelUp", decisions}` wraps `applyLevelUp`.

- [ ] **Step 1: Write failing tests** in `test/levelUp.test.ts`: Rogue 2→3 requires subclass, missing/invalid throws, valid "Assassin" sets subclass and copies Assassin level-3 feature keys, average HP gain `floor(8/2)+1+CONmod`, hit die total increments preserving used; rolled die 8 works, 0/9 rejects; Rogue 3→4 requires ASI/feat, average or rolled gain plus ASI; CON ASI `{constitution:2}` adds baseline level gain then CON retroactive `+4` at level 4 (assert max/current), feat stored in `feats` and repeatable second ASI at 8 gets `(2)`; Rogue 3→5 no ASI requirement and unexpected ASI decision rejects; Rogue 5→6 requires exactly 2 Expertise candidates, marks skills `"expertise"`, saves `selection` on `"Expertise (Level 6)"`, rejects wrong count/duplicate/already expertise/candidate; level 20 and multiclass reject; Sorcerer 1→2 updates slot table, preserves used slot 1, allows spell selection from pool, rejects unknown/non-pool/cross-list duplicate, preserves spells when `spells` omitted; other class `spells` rejects; invalid command leaves prior character unchanged.
- [ ] **Step 2–4:** TDD implement/run `npx vitest run test/levelUp.test.ts test/characterCommands.test.ts` + existing tests + tsc.
- [ ] **Step 5: Commit** `add guided level-up rules and command`.

### Task 11: Session provider, repository wiring, and routes

**Files:**
- Create: `src/components/CharacterSessionProvider.tsx`, `src/app/characters/page.tsx`, `src/app/character/[id]/page.tsx`
- Modify: `src/app/page.tsx`, `src/app/create/page.tsx`, `src/app/mock/[slug]/page.tsx`, `src/components/charSheets/newCharSheet.tsx` (add `"use client"`, remove prop-sync/read store from provider)

**Interfaces:**
- `CharacterSessionProvider` props `{ record: CharacterRecord; repository: CharacterRepository; actorId: string; children: React.ReactNode }`; context hook `useCharacterSession(): { record; isBusy; error; clearError; dispatchCommand(command):Promise<void>; rollLog: RollLogEntry[]; addRoll(entry); clearRolls() }`. On mount/update sets `useCharacterStore.setCharacter(record.character)`; dispatch serializes via promise chain, calls `repository.applyCommand(actorId, record.id, command)`, updates local record and Zustand character; catches errors into `error` and keeps previous record. Define/export `RollLogEntry` UI type (can reuse/extend `RollResult` with `id`).
- `getWebCharacterRepository()` accessed only inside client effects/handlers; pages `"use client"`.
- `/`: placeholder login with Continue button/link to `/characters` (no auth).
- `/characters`: load `listForUser(DEV_USER_ID)`, states loading/error/empty, list cards with name/class/subclass/level/updated, open link, delete (`confirm`) calls repo delete then refresh, Create link `/create`, demo mocks list from `MOCK_CHARACTER_LIST` linking `/mock/[slug]`.
- `/character/[id]`: `use(params)`, load `get(DEV_USER_ID, id)`; loading/not-found/error states with link to `/characters`; render provider + `DnDCharacterStatsSheet`.
- `/create`: on valid submit save via `repo.create(DEV_USER_ID, character)`, navigate `/character/${record.id}`, display save error; remove direct store set. Keep existing preview/validation intact.
- `/mock/[slug]`: client page uses current mock entry, creates a new `MemoryCharacterRepository` per mount and creates seeded record from cloned `mock.character` in effect; renders provider + sheet (no localStorage); keep top bar switch mock; reset on refresh/revisit/switch.

- [ ] **Step 1:** Write code; no new unit tests required for routing; add small `RollLogEntry` type.
- [ ] **Step 2:** Run `npx tsc --noEmit` (known private-scripts errors only) and `npm run build`; fix compile issues.
- [ ] **Step 3:** Commit `wire persistent character routes and session provider`.

### Task 12: Sheet editing UI, alignment grid, HP controls, rest toolbar, rolls/log

**Files:**
- Create: `src/components/character/AlignmentGrid.tsx`, `src/components/character/SheetToolbar.tsx`, `src/components/character/RollLog.tsx`
- Modify: `src/components/charSheets/newCharSheet.tsx`, existing Skill/save components in same file or `src/components/charSheets/*` as needed

**Interfaces:**
- `AlignmentGrid({ value, onChange })` renders 3×3 buttons from `ALIGNMENTS` order (LG NG CG / LN TN CN / LE NE CE), accessible selected state; onChange alignment.
- `SheetToolbar` renders always-visible Short Rest / Long Rest buttons (`dispatchCommand({type:"shortRest"|"longRest"})`), Level Up button (wired Task 14 placeholder/hook acceptable? Better Task 14 adds dialog; in Task 12 render slot/button disabled/omitted until Task14; avoid noncompiling), roll log toggle/count, current busy/error banner with dismiss.
- `RollLog({ entries, onClear })` shows label/dice/modifier/total/flags. For entries with a `natural` d20, show a “Use Lucky” button when the character owns a feature named `Lucky` with available charges; clicking it dispatches `useFeatureCharge` for that owned feature key and adds the `applyLucky(entry.result)` result as a new log entry.
- Sheet fields wired via provider dispatch + local drafts commit on blur/Enter: name, playerName, alignment grid, XP, max HP, temp HP, current HP, damage/heal amount+buttons, hit dice total/used, death saves, personality/ideals/bonds/flaws textareas (string[] ↔ lines), notes in Notes tab later; race/background/class-level read-only; remove/hide Faction and DCI. Keep stats presentational. Add roll buttons to skills/saves calling rolls with `useCharacterSession().addRoll`; set `"use client"`.

- [ ] **Step 1:** Implement UI wiring using existing classes/styles; no component test runner. Ensure controls have labels, type="button", keyboard usable.
- [ ] **Step 2:** Run `npx tsc --noEmit` and `npm run build`; fix.
- [ ] **Step 3:** Commit `wire editable sheet fields, alignment, rests, and roll log`.

### Task 13: Tab panels, inventory/currency, spells, actions, feature cards, Extra Feats

**Files:**
- Create: `src/components/character/CurrencyPanel.tsx`, `src/components/character/FeatManager.tsx`
- Modify: `src/components/charBox/mainBox.tsx`, `inventoryBox.tsx`, `spellBox.tsx`, `actionBox.tsx`, `characterFeatureBox.tsx`, `src/components/lib/FeatureCard.tsx`, `src/utils/feature.ts` (remove old store-coupled exports/import and store usage), `src/stores/CharacterStore.ts` (keep read model `character`/`setCharacter`; remove unused `updateCharacterField`/`levelUpCharacter` if no remaining callers after grep)

**Interfaces:**
- `mainBox.tsx`: Background tab renders stored `character.background` name/source, skills/tools/languages, gold, background feature descriptions; Notes tab textarea commits `setNotes`; Extras renders `FeatManager`; rest buttons remain in SheetToolbar (not SpellBox).
- `inventoryBox.tsx`: dispatch add/update quantity/remove/equip commands; fix add key merging; render CurrencyPanel (5 coin inputs partial `setCurrency`); keep picker/custom forms.
- `spellBox.tsx`: remove rest buttons/early return placement (no-spell message rendered inside content only); cast/restore slot buttons dispatch commands; spell rows have roll attack/damage buttons (`rollSpellAttack`/`rollSpellDamage`, add result to roll log) where data exists.
- `actionBox.tsx`: weapon attack/damage roll buttons (use `rollAttack`/`rollWeaponDamage`, add log); feature damage roll button (`rollFeatureDamage`) and Sneak Attack used-this-turn toggle (dispatch `setFeatureUsedThisTurn`); feature rows roll/use where feasible; keep focus-click behavior.
- `characterFeatureBox.tsx`: level-filter `getAllFeatures` via `getUnlockedFeaturesByLevel`; click sets focus.
- `FeatureCard.tsx`: use provider dispatch for charge Use/+ /Recharge, show charges when `charges != null` treating `chargesUsed ?? 0`, show used-this-turn toggle for Sneak Attack, damage roll button; no direct store mutation.
- `FeatManager.tsx`: browse `XPHB_FEATS_BY_CATEGORY`, add with ability pick UI based on `metadata.ability` (option selector + ability keys), allow repeatable copies, remove by feat key, show errors; mock/custom owned feats (e.g. Lucky) list with remove; no prerequisite enforcement. Reuse add/remove commands.

- [ ] **Step 1:** Implement components; grep for old `consumeCharge/incrementCharge/recharge/saveFeature/updateCharacterField/levelUpCharacter` callers and remove store wrappers only when all callers migrated.
- [ ] **Step 2:** Run `npx tsc --noEmit`, `npm run lint`, `npm run build`; validate no storage/react import violations in core (`Select-String`/grep).
- [ ] **Step 3:** Commit `wire inventory, spells, actions, features, and extra feats`.

### Task 14: Level-up dialog UI

**Files:**
- Create: `src/components/character/LevelUpDialog.tsx`
- Modify: `src/components/character/SheetToolbar.tsx`, `src/components/charSheets/newCharSheet.tsx`/`mainBox` as needed to open dialog

**Interfaces:**
- Uses `getLevelUpRequirements(character)` to render steps: HP average or roll (in-app `rollDie(hitDie)` with displayed result), subclass select if `subclassOptions.length`, ASI/feat chooser using `FeatManager`/same ability pick UI or simple select + ability pick controls (validated by command), Expertise checkboxes when required (exact 2), Sorcerer spell checkboxes from `spellPool`. Shows upcoming feature names, busy/error, Confirm dispatches `{type:"levelUp", decisions}`; close on success; disable at level 20 or multiclass error.

- [ ] **Step 1:** Implement accessible dialog (buttons/labels/focus basics); reuse components/styles.
- [ ] **Step 2:** Run `npx tsc --noEmit`, `npm run lint`, `npm run build`.
- [ ] **Step 3:** Commit `add guided level-up dialog`.

### Task 15: Final verification and documentation

**Files:**
- Modify: `DESIGN.md` (architecture changes: core/commands/storage/routes/new components, shortcuts/limitations)

- [ ] **Step 1:** Run `npm test`, `npm run lint`, `npm run build`, `npx tsc --noEmit`; fix regressions (private-assets script tsc errors allowed; no other errors).
- [ ] **Step 2:** Manual smoke if dev server/browser available: `/` Continue → `/characters` → Create Rogue → `/character/[id]` reload persists → skill/save rolls/log → damage/heal → Short Rest vs Long Rest values → Level Up 2→3/3→4 → Extra Feats add/remove including second ASI/CON HP → background/notes/currency/inventory → `/mock/rogue-assassin` edits work then reset on refresh/switch.
- [ ] **Step 3:** Update `DESIGN.md` with new architecture/limitations and commit `update design map and finalize extended play`.

## Self-Review Checklist (completed inline)

- Spec coverage checked across persistence/codec/repository, rests, dice/helpers, Extra Feats, guided level-up, editable sheet/alignment/currency/tabs, background application, routes/mocks, tests/docs.
- Signatures consistent across tasks (`applyCharacterCommand`, `CharacterRepository`, `LevelUpDecisions`, `getLevelUpRequirements`, `applyLevelUp`, roll helpers, `useCharacterSession`).
- Review Focus items each pinned to tests in Tasks 2–10.
