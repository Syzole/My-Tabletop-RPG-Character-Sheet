# XPHB Feats Conversion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Convert the 17 XPHB SRD feats into a committed app-side catalog and make their static numeric bonuses and ability score increases work on the character.

**Architecture:** A node generator turns `src/private-assets/sources/feats.json` into `Feature` entries in `src/constants/feats.ts` (read-only catalog). Static bonuses ride on `Feature.modifiers` through the existing `getModifiers` pipeline with two new hooks (initiative, AC). Ability increases are applied to `baseStats` by pure `addFeat`/`removeFeat` helpers in `src/utils/feats.ts`, which record applied deltas on the owned feat copy.

**Tech Stack:** TypeScript, React app helpers (pure utils), Node ESM script, tsx assert-based smoke script.

**Spec:** `docs/superpowers/specs/2026-12-27-xphb-feats-design.md`

## Global Constraints

- Pool is exactly 17 feats with `source === "XPHB" && (srd52 || basicRules2024)`; no other sources.
- Generated catalog lives app-side at `src/constants/feats.ts`; app never reads `src/private-assets/sources` at runtime.
- `Character.feats` is keyed by feat name; already-owned feats are rejected (repeatable instances out of scope).
- Helpers are pure: never mutate the input `Character` or catalog entries; clone via `cloneFeatureInstance`.
- Ability increase caps: 20 default, 30 for epic boons; reject over-cap picks instead of clamping.
- Scripts live under `src/private-assets/scripts/` (submodule workspace); commit only main-repo app files and docs by scoped path. Do not stage unrelated dirty files (`DESIGN.md`, `src/app/page.tsx`, `src/constants/spells.ts`, `src/app/mock/`, `src/constants/mockCharacters.ts`).
- Leave `DESIGN.md` untouched this pass (it already has unrelated uncommitted spell edits).

## Review Focus

- Ability pick overflow: adding ASI/Grappler at 20 or a boon at 30 must throw, never exceed the max.
- Removal drift: `removeFeat` must restore `baseStats` to the pre-add values and stop feat modifiers.
- ASI dual option: `{ strength: 2 }` and `{ strength: 1, dexterity: 1 }` both valid; malformed mixes throw.
- Defense only while armor is equipped; `calculateAC`/`calculateInitiative` unchanged without the feat.
- Only owned feats apply modifiers through `getAllFeatures`; removing a feat turns its bonus off.

---

### Task 1: Feat Catalog Conversion

**Files:**
- Create: `src/types/feat.ts`
- Create: `src/private-assets/scripts/genFeats.mjs`
- Create: `src/constants/feats.ts` (generated)
- Create: `src/private-assets/scripts/smokeFeats.ts`

**Interfaces:**
- Produces: `AbilityKey`, `FeatCategory`, `FeatAbilityOption`, `FeatMetadata` from `src/types/feat.ts`; `XPHB_FEATS: Record<string, Feature>` and `XPHB_FEATS_BY_CATEGORY: Record<FeatCategory, Record<string, Feature>>` from `src/constants/feats.ts`.

- [ ] **Step 1: Add feat types in `src/types/feat.ts`**

```ts
export type AbilityKey = "strength" | "dexterity" | "constitution" | "intelligence" | "wisdom" | "charisma";
export type FeatCategory = "Origin" | "General" | "Fighting Style" | "Epic Boon";
export type FeatAbilityOption = { from: AbilityKey[]; amount: number; count: number; max: number };
export type FeatMetadata = {
  category: FeatCategory;
  prerequisite?: unknown[];
  repeatable?: boolean;
  ability?: FeatAbilityOption[];
  appliedAbilityIncreases?: Partial<Record<AbilityKey, number>>;
};
```

- [ ] **Step 2: Write catalog smoke checks in `src/private-assets/scripts/smokeFeats.ts`**

Follow the manual `check(condition, message)` style of `smokeItems.ts`. Import `XPHB_FEATS`, `XPHB_FEATS_BY_CATEGORY` from `@/constants/feats`. Assert:
- 17 entries; category counts General 2, Origin 4, Fighting Style 4, Epic Boon 7; `XPHB_FEATS_BY_CATEGORY` totals match.
- Every feat has `source === "Feat"`, `type === "Passive"`, non-empty `description`, and no `{@` tags.
- Archery `modifiers` = `[{ target: "attackRoll", value: 2, condition: { attackType: "ranged" } }]`.
- Defense `modifiers` = `[{ target: "ac", value: 1, condition: { isWearingArmor: true } }]`.
- Alert `modifiers` = `[{ target: "initiative", valueFrom: "proficiencyBonus" }]`.
- Ability Score Improvement metadata has two options: `{ from: all six AbilityKeys, amount: 2, count: 1, max: 20 }` and `{ from: all six, amount: 1, count: 2, max: 20 }`.
- Grappler has one option `{ from: ["strength", "dexterity"], amount: 1, count: 1, max: 20 }`.
- Boon of Spell Recall has one option `{ from: ["intelligence", "wisdom", "charisma"], amount: 1, count: 1, max: 30 }`.
- Grappler and Magic Initiate have no `modifiers`.

- [ ] **Step 3: Run smoke script to confirm it fails**

Run: `npx tsx --tsconfig tsconfig.json src/private-assets/scripts/smokeFeats.ts`
Expected: failure because `src/constants/feats.ts` does not exist.

- [ ] **Step 4: Write `src/private-assets/scripts/genFeats.mjs`**

Mirror `genSpells.mjs` structure (local paths, assertions, sorted output, header comment `// Generated by node src/private-assets/scripts/genFeats.mjs. Do not edit.`). Filter and assert 17 feats. Flatten entries with a local `flattenEntries` adapted from `genSpells.mjs` (nested objects with `name` include the name; `{type:"list", items}` includes items); strip 5etools tags. Map `category` via `{ G: "General", O: "Origin", FS: "Fighting Style", EB: "Epic Boon" }` and throw on unknown. Map `ability` raw entries to `FeatAbilityOption[]`:

```js
const ABILITY_KEYS = { str: "strength", dex: "dexterity", con: "constitution", int: "intelligence", wis: "wisdom", cha: "charisma" };
// per raw option: choose.from -> mapped keys; amount = choose.amount ?? 1; count = choose.count ?? 1; max = raw.max ?? 20; throw for unsupported shapes
```

Keep `metadata: { category, prerequisite: raw.prerequisite, repeatable: raw.repeatable || undefined, ability }` (omit absent fields) and apply the hand-written modifier table:

```js
const MODIFIERS_BY_FEAT = {
  Archery: [{ target: "attackRoll", value: 2, condition: { attackType: "ranged" } }],
  Defense: [{ target: "ac", value: 1, condition: { isWearingArmor: true } }],
  Alert: [{ target: "initiative", valueFrom: "proficiencyBonus" }],
};
```

Emit `src/constants/feats.ts` importing `featureType` / `Feature` from `@/types/feature` and `FeatCategory` from `@/types/feat`, exporting `XPHB_FEATS` keyed by sorted name and `XPHB_FEATS_BY_CATEGORY` built from the same feature objects.

- [ ] **Step 5: Run generator and smoke script**

Run: `node src/private-assets/scripts/genFeats.mjs`
Run: `npx tsx --tsconfig tsconfig.json src/private-assets/scripts/smokeFeats.ts`
Expected: all checks pass. (`tsc` will flag `"initiative"` as a modifier target until Task 2 adds the context type.)

- [ ] **Step 6: Commit app-side catalog files**

```bash
git add src/types/feat.ts src/constants/feats.ts
git commit -m "add XPHB SRD feat catalog" -- src/types/feat.ts src/constants/feats.ts
```

---

### Task 2: Numeric Modifier Hooks (Archery, Defense, Alert)

**Files:**
- Modify: `src/types/modifiers.ts`
- Modify: `src/utils/character.ts`
- Extend: `src/private-assets/scripts/smokeFeats.ts`

**Interfaces:**
- Consumes: `XPHB_FEATS` from Task 1; `getModifiers(character, context)` already handles `valueFrom` and conditions.
- Produces: `InitiativeContext { type: "initiative" }` in `ModifierContext`; `calculateAC(character)` and `calculateInitiative(character)` include feat modifiers.

- [ ] **Step 1: Add failing runtime smoke checks**

In `smokeFeats.ts`, add a minimal `Character` fixture modeled on `makeCharacter` in `smokeFeatureUnlocks.ts` (level parameter, `baseStats` all 10, empty proficiencies/skills/savingThrows/equipment, no armor). Import `calculateAC`, `calculateInitiative`, `calculateAttackBonus` from `@/utils/character`, `PHB_BASE_ITEMS` from `@/constants/items`, and `Weapon` type. Assert on a level-5 fixture:
- `calculateAC(base)` = 10; with `armor` set to `{ ...structuredClone(PHB_BASE_ITEMS["Leather Armor"]), equipped: true }` = 11; adding `feats: { Defense: structuredClone(XPHB_FEATS.Defense) }` makes it 12; without armor Defense adds 0.
- `calculateInitiative(base)` = 0; with Alert feat = 3 (proficiency bonus at level 5).
- `calculateAttackBonus(PHB_BASE_ITEMS["Longbow"] as Weapon, character)` with Archery owned is 2 higher than without; `calculateAttackBonus(PHB_BASE_ITEMS["Longsword"] as Weapon, ...)` is unchanged by Archery.

- [ ] **Step 2: Run smoke script to verify failures**

Run: `npx tsx --tsconfig tsconfig.json src/private-assets/scripts/smokeFeats.ts`
Expected: AC, initiative, and ranged attack assertions fail.

- [ ] **Step 3: Implement hooks**

In `src/types/modifiers.ts` add `export type InitiativeContext = { type: "initiative" };` and include it in `ModifierContext`.

In `src/utils/character.ts`:
- `calculateInitiative`: return `dexterityModifier + (getModifiers(character, { type: "initiative" }) ?? 0)`.
- `calculateAC`: compute `const bonus = getModifiers(character, { type: "ac", isWearingArmor: !!character.armor?.equipped }) ?? 0;` and add it to both the armored return and the unarmored `10 + dexterityModifier` return.

- [ ] **Step 4: Verify**

Run: `npx tsx --tsconfig tsconfig.json src/private-assets/scripts/smokeFeats.ts`
Run: `npx tsc --noEmit`
Expected: smoke checks pass; no new errors in app files (pre-existing `src/private-assets/scripts/*` errors may remain).

- [ ] **Step 5: Commit hooks**

```bash
git add src/types/modifiers.ts src/utils/character.ts
git commit -m "wire AC and initiative modifiers for feats" -- src/types/modifiers.ts src/utils/character.ts
```

---

### Task 3: Feat Add/Remove Helpers with Ability Increases

**Files:**
- Create: `src/utils/feats.ts`
- Extend: `src/private-assets/scripts/smokeFeats.ts`

**Interfaces:**
- Consumes: `XPHB_FEATS`, `FeatMetadata`, `AbilityKey`, `cloneFeatureInstance` (`src/utils/featureUnlocks.ts`), `getAllFeatures` (`src/utils/feature.ts`) for integration test.
- Produces:
  - `addFeat(character: Character, featName: string, abilityPicks?: Partial<Record<AbilityKey, number>>): Character`
  - `removeFeat(character: Character, featName: string): Character`

- [ ] **Step 1: Add failing smoke checks**

On the all-10 fixture:
- `addFeat(base, "Ability Score Improvement", { strength: 2 })` leaves `base` untouched; result has `baseStats.strength === 12`, other stats 10, and `result.feats["Ability Score Improvement"].metadata.appliedAbilityIncreases` deep-equals `{ strength: 2 }`.
- Dual option: `{ strength: 1, dexterity: 1 }` yields 11/11.
- Invalid picks throw: `{ strength: 3 }`, `{ strength: 1, dexterity: 2 }`, three abilities, omitted picks for ASI.
- Grappler accepts `{ strength: 1 }` or `{ dexterity: 1 }`, rejects `{ intelligence: 1 }` and `{ strength: 2 }`.
- Cap 20: base strength 18 + ASI `{ strength: 2 }` works (20); base strength 20 + ASI `{ strength: 2 }` throws; base strength 19 + ASI `{ strength: 2 }` throws.
- Boon cap 30: `Boon of Spell Recall` with charisma 20 accepts `{ charisma: 1 }` -> 21; charisma 30 throws; rejects `{ strength: 1 }`.
- `addFeat(base, "Archery")` works with no picks; `addFeat(base, "Archery", { dexterity: 1 })` throws.
- Unknown feat name throws; adding a feat already owned throws.
- `removeFeat(asiResult, "Ability Score Improvement")` restores original stats and removes the key; removing again returns unchanged stats.
- Pipeline: on the level-5 fixture, `addFeat(base, "Alert")` makes `calculateInitiative` 3 and `getAllFeatures(result)` contains Alert; `removeFeat` returns initiative to 0 and drops the feat.

- [ ] **Step 2: Run smoke script to verify failure**

Run: `npx tsx --tsconfig tsconfig.json src/private-assets/scripts/smokeFeats.ts`
Expected: fails resolving `@/utils/feats`.

- [ ] **Step 3: Implement `src/utils/feats.ts`**

- Read metadata via `const metadata = feature.metadata as FeatMetadata | undefined;`.
- `addFeat`: look up `XPHB_FEATS[featName]` (throw if missing); throw if `character.feats?.[featName]` exists; `const feat = cloneFeatureInstance(catalogFeat)` (check its signature and use it as existing code does; if it returns a clone of feature, keep same import style); when `metadata?.ability?.length`:
  - require `abilityPicks` with keys matching exactly one option: `Object.keys(picks).length === option.count`, every key in `option.from`, every picked value `=== option.amount`; throw if none matches.
  - verify `character.baseStats[key] + value <= option.max` for every pick (throw otherwise).
  - write `feat.metadata = { ...metadata, appliedAbilityIncreases: { ...picks } }` and return new Character with new `baseStats` and new `feats: { ...(character.feats ?? {}), [featName]: feat }`.
  - when no ability options: throw if picks has any keys; otherwise store clone with no applied increases.
- `removeFeat`: if `!character.feats?.[featName]` return `character`; read `appliedAbilityIncreases` from its metadata; build new `baseStats` subtracting each recorded value; build new `feats` copy without the key; return new Character.
- Export both functions; keep all inputs unmutated.

- [ ] **Step 4: Verify all checks**

Run: `npx tsx --tsconfig tsconfig.json src/private-assets/scripts/smokeFeats.ts`
Run: `npx tsx --tsconfig tsconfig.json src/private-assets/scripts/smokeFeatureUnlocks.ts`
Run: `npx tsc --noEmit`
Expected: both smoke scripts pass; no new app type errors.

- [ ] **Step 5: Commit helper**

```bash
git add src/utils/feats.ts
git commit -m "add feat apply/remove helpers with ability increases" -- src/utils/feats.ts
```

---

### Task 4: Final Verification

- [ ] **Step 1: Run smoke scripts and typecheck**

Run: `npx tsx --tsconfig tsconfig.json src/private-assets/scripts/smokeFeats.ts`
Run: `npx tsx --tsconfig tsconfig.json src/private-assets/scripts/smokeFeatureUnlocks.ts`
Run: `npx tsx --tsconfig tsconfig.json src/private-assets/scripts/smokeSpecies.ts`
Run: `npx tsc --noEmit`
Expected: all smoke scripts exit 0; no new app type errors.

- [ ] **Step 2: Confirm clean scoped working tree**

Run: `git status --short`
Expected: only pre-existing unrelated changes remain; no untracked app files from this plan.
