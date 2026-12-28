# XPHB Feats Conversion Design

## Intent

Start converting D&D 2024 (XPHB) feats from the 5etools source into app-side `Feature` data, using a small testing pool, and make the number-changing feats in that pool actually affect the character sheet.

## Goals

- Generate committed `src/constants/feats.ts` from `src/private-assets/sources/feats.json` for the 17 XPHB feats marked `srd52` or `basicRules2024`.
- Export `XPHB_FEATS` and `XPHB_FEATS_BY_CATEGORY` (Origin, General, Fighting Style, Epic Boon).
- Map static numeric bonuses to `Feature.modifiers` and wire the `getModifiers` hooks the pool needs: ranged attack (already wired), AC while armored, initiative.
- Handle ability score increases (Ability Score Improvement, Grappler, the 7 epic boons) by applying chosen bumps to `baseStats` with a cap (20, or 30 for boons), recording the applied amounts on the feat instance, and subtracting them when the feat is removed.
- Cover the catalog, numeric effects, and ability handling with an assert-based smoke script.

## Non-goals

- Feat picker UI, prerequisite enforcement, level/class gating, and repeatable feat instances (`Character.feats` is keyed by name).
- Mechanics beyond static numbers in this pool: damage dice modification (Great Weapon Fighting), bonus-attack damage (Two-Weapon Fighting), rerolls (Savage Attacker), granted spells (Magic Initiate), granted proficiencies (Skilled), advantage/conditions (Grappler), teleporting/invisibility/truesight boons. These remain description-only.
- Other feat sources (PHB 2014, full XPHB 77, etc.).

## Constraints

- No backend; character state is in-memory. Helpers are pure (`Character` in, `Character` out) and callers write through the store.
- `getAllFeatures` merges `character.feats` last; catalog entries are read-only and cloned onto the character.
- Generated app data is committed in `src/constants/`; the app never reads `src/private-assets/sources` at runtime.

## Approaches

### Testing pool

1. **17 XPHB `srd52`/`basicRules2024` feats (chosen):** small, includes both requested examples (Archery, Ability Score Improvement), plus Defense/Alert/boons. PHB 2014 has almost no SRD feats; full XPHB is too wide for a first pass.
2. Full XPHB (77): much more data and many unmodeled mechanics.
3. PHB 2014 (42): lacks Archery and ASI, so it does not cover the request.

### Ability score increases

1. **Apply to `baseStats` at add time and record applied choices (chosen):** matches how the create form and sheet already edit `baseStats`; no changes to every stat reader.
2. Store picks and compute effective stats at read time: cleaner long-term, but requires migrating every `baseStats` reader; deferred.

### Static numeric bonuses

1. **Data-driven modifiers plus only the hooks the pool needs (chosen):** Archery already works through `calculateAttackBonus`; add `initiative` and AC hooks for Alert and Defense.
2. Broaden modifier wiring for all future feats: unnecessary for this pool.

## How It Works

- `src/private-assets/scripts/genFeats.mjs` mirrors `genSpells.mjs`: filters `source === "XPHB" && (srd52 || basicRules2024)`, asserts 17 feats, flattens entry blocks (preserving section names and list items), strips 5etools tags, emits one `Feature` per feat with `source: "Feat"`, `type: Passive`, and `metadata: { category, prerequisite, repeatable?, ability? }`.
- A small `MODIFIERS_BY_FEAT` table in the generator supplies `modifiers` for the pool's static numeric feats: Archery (`attackRoll`, ranged, +2), Defense (`ac`, `isWearingArmor: true`, +1), Alert (`initiative`, `valueFrom: "proficiencyBonus"`).
- Ability metadata is normalized to `FeatAbilityOption[]`, one entry per raw alternative: `{ from: AbilityKey[], amount: number, count: number, max: number }`. 5etools `choose.from` is mapped to app stat keys; `amount` and `count` default to 1; `max` defaults to 20. ASI yields two options: +2 to one ability or +1 to two. Unsupported ability shapes throw in the generator.
- `src/types/feat.ts` holds `FeatCategory`, `AbilityKey`, `FeatAbilityOption`, and `FeatMetadata` (including `appliedAbilityIncreases` recorded at runtime).
- Modifier hooks:
  - Add `InitiativeContext { type: "initiative" }` to `ModifierContext`; `calculateInitiative` adds `getModifiers(character, { type: "initiative" })`.
  - `calculateAC` adds `getModifiers(character, { type: "ac", isWearingArmor: !!character.armor?.equipped })`.
- `src/utils/feats.ts`:
  - `addFeat(character, featName, abilityPicks?)` looks up `XPHB_FEATS`, clones the catalog entry, rejects unknown or already-owned feats, validates that picks match exactly one ability option (correct keys, count, amounts) and do not exceed each option's max, applies the increases to `baseStats`, records them in `metadata.appliedAbilityIncreases`, and stores the feat in `character.feats`.
  - Ability feats require picks; non-ability feats reject picks.
  - `removeFeat(character, featName)` subtracts recorded increases from `baseStats` and removes the feat; returns the character unchanged if not owned.
- Generated header documents regeneration via `node src/private-assets/scripts/genFeats.mjs`.
- `src/private-assets/scripts/smokeFeats.ts` verifies catalog contents, modifier-driven calculations on a fixture character, ability validation/caps/removal, and feature pipeline integration.

## Decisions Left to the Builder

- Follow existing converter conventions for flattened description formatting.
- Over-cap ability increases are rejected (throw), not clamped, so recorded deltas always equal what was applied.
- Do not update `DESIGN.md` in this pass because it already contains unrelated uncommitted spell-conversion edits.
