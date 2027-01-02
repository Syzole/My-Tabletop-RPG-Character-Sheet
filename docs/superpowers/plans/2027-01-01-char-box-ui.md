# Character Box UI Fix Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the tabbed character panel (`src/components/charBox/`) stable, roomy, and obvious to interact with.

**Architecture:** Presentational changes inside existing `charBox` components. No new dependencies, no command/rule changes. Tests are not feasible for these pure layout tweaks (no component test runner); verify with `npx tsc --noEmit`, `npm run build`, and a Playwright/dev-server visual smoke check.

**Tech Stack:** Next.js 16 App Router, React 19, Tailwind CSS 4 + DaisyUI 5, TypeScript.

**Spec:** `docs/superpowers/specs/2027-01-01-char-box-ui-design.md`

## Global Constraints
- Keep existing command dispatch and data writes unchanged.
- Keep existing DaisyUI/Tailwind styling conventions; no new UI library or dependency.
- Do not touch unrelated dirty files in the working tree.
- Visual-only change: do not rename data fields or alter `utils`, `types`, `stores`, or `constants`.

## Review Focus
- Clicking a roll button inside a clickable row must roll, not open the info card (`stopPropagation` on every inner button).
- Disabled/empty rows (no weapon bonus, no feature damage) must not render broken buttons.
- Tab switching must not change the outer panel height on any tab, including short Notes/Background content.
- Tools/languages display must title-case every entry, including multi-word/set values.
- Quantity `-` at 1 or undefined must remain disabled.

---

### Task 1: Stable panel body + Background prof formatting

**Files:**
- Modify: `src/components/charBox/mainBox.tsx`

**Interfaces:**
- Produces: panel body wrapper with a stable height and internal vertical scroll, used by all tabs.
- Produces: `BackgroundPanel` formats `proficiencies.tools` and `proficiencies.languages` via `camelCaseToTitleCase`.

- [ ] **Step 1: Give the tab body a stable, scrollable footprint**
  In `mainBox.tsx`, change the content wrapper from:
  `className="min-h-[420px] bg-base-100 p-4 sm:p-5"`
  to:
  `className="h-[min(70vh,36rem)] min-h-[420px] overflow-y-auto bg-base-100 p-4 sm:p-6"`.
  This gives every tab the same height and scrolls tall content inside the panel instead of moving the page.

- [ ] **Step 2: Title-case background tools and languages**
  In `BackgroundPanel`, map tools with `Array.from(background.proficiencies.tools).map(camelCaseToTitleCase).join(", ")`.
  For languages, wrap the language name in `camelCaseToTitleCase(language)` before the count suffix, keeping `(`${language} (${count})`)` behavior.

- [ ] **Step 3: Verify**
  Run `npx tsc --noEmit`. Expected: no new errors in `src/components/charBox/` (existing errors only in `src/private-assets/scripts/*`, if any).

- [ ] **Step 4: Commit**
  `git add -- src/components/charBox/mainBox.tsx && git commit -m "Stabilize character box tab height and format background proficiencies"`

---

### Task 2: Actions tab roll buttons + roomier layout

**Files:**
- Modify: `src/components/charBox/actionBox.tsx`

**Interfaces:**
- Consumes: existing `addRoll`, `rollAttack`, `rollWeaponDamage`, `rollFeatureDamage`, `setFocusItem`.
- Produces: weapon Hit/DC and Damage cells are roll buttons; feature Damage cell is a roll button; redundant Notes-cell buttons removed.

- [ ] **Step 1: Make weapon hit and damage numbers the roll buttons**
  In `ActionTableRow` weapon branch:
  - Hit/DC cell renders a `<button type="button" className="btn btn-xs btn-outline font-semibold tabular-nums">` showing `hitText`, `onClick` stopping propagation then `addRoll(rollAttack(character, target))`.
  - Damage/Type cell renders a `<button type="button" className="btn btn-xs btn-outline tabular-nums">` showing `` `${damage} ${capitalizeFirstLetter(damageType)}` ``, `onClick` stopping propagation then `addRoll(rollWeaponDamage(character, target))`.
  - Notes cell shows only the formatted properties text; delete the separate Attack/Damage buttons.

- [ ] **Step 2: Make feature damage a roll button**
  In the feature branch, when `target.damage` exists render the damage text inside a `btn btn-xs btn-outline` button that stops propagation and calls `addRoll(rollFeatureDamage(target))`; otherwise show `--`. Delete the separate `Roll` button. Keep the Sneak Attack `Used` checkbox in Notes.

- [ ] **Step 3: Roomier table**
  Use `px-3 py-3` on table cells, `p-3` padding on the properties/notes cell, and keep `overflow-x-auto` for narrow screens. Add `mb-4` to the filter pill row. Keep the existing 5-column structure and widths.

- [ ] **Step 4: Verify**
  Run `npx tsc --noEmit`. Expected: no new errors.

- [ ] **Step 5: Commit**
  `git add -- src/components/charBox/actionBox.tsx && git commit -m "Make action roll values clickable and roomier"`

---

### Task 3: Spells and Inventory breathing room

**Files:**
- Modify: `src/components/charBox/spellBox.tsx`
- Modify: `src/components/charBox/inventoryBox.tsx`

**Interfaces:**
- No exported interface changes; only classes/markup.

- [ ] **Step 1: Spells**
  In `spellBox.tsx`: increase `SpellTable` cell padding from `px-2 py-2`/`px-3 py-2` to `px-3 py-3`. Change the Cast cell action stack to `flex flex-wrap items-center justify-end gap-1.5` so Cast, Roll Attack and Roll Damage can sit side-by-side instead of a tall stack. Increase `SpellSlotBoxes` dot size from `h-4 w-4` to `h-5 w-5` with `mr-1.5`.

- [ ] **Step 2: Inventory**
  In `inventoryBox.tsx`: change table cell padding from `px-2 py-2` to `px-3 py-2.5`. Make quantity buttons `btn btn-ghost btn-sm px-2` with `min-w-7` on the quantity text and `gap-1.5` on the control, preserving disabled logic for quantity 1/undefined.

- [ ] **Step 3: Verify**
  Run `npx tsc --noEmit`. Expected: no new errors.

- [ ] **Step 4: Commit**
  `git add -- src/components/charBox/spellBox.tsx src/components/charBox/inventoryBox.tsx && git commit -m "Loosen spell and inventory table density"`

---

### Task 4: Character tab compact feature list

**Files:**
- Modify: `src/components/charBox/characterFeatureBox.tsx`

**Interfaces:**
- Consumes: `useCharacterSession()` (`record.character`), `useFocusStore()`, `getAllFeatures(character)`, `getUnlockedFeaturesByLevel`.
- Produces: list of feature rows; clicking a row calls `setFocusItem(feature, name)`.

- [ ] **Step 1: Replace the description table with compact rows**
  In `characterFeatureBox.tsx`:
  - Switch from `useCharacterStore` to `useCharacterSession` for `character` so it stays in sync with the session record.
  - Render `<ul className="divide-y divide-base-200">`; each feature is a `<li>` containing a full-width `<button type="button" className="flex w-full flex-col gap-1 px-1 py-3 text-left transition-colors hover:bg-base-200/50 sm:flex-row sm:items-start sm:justify-between sm:gap-4">`.
  - Left: feature name (`font-medium`) plus source/type sub-line (`text-xs opacity-60`, e.g. `feature.source ?? camelCaseToTitleCase(feature.type)`).
  - Right: description with `line-clamp-2 text-xs opacity-80 sm:max-w-[60%]`.
  - Keep empty state `No features available.`

- [ ] **Step 2: Verify**
  Run `npx tsc --noEmit`. Expected: no new errors.

- [ ] **Step 3: Commit**
  `git add -- src/components/charBox/characterFeatureBox.tsx && git commit -m "Simplify character tab feature list"`

---

### Task 5: Full verification

**Files:** none (verification only)

- [ ] **Step 1: Build check**
  Run `npx tsc --noEmit` and `npm run build`. Expected: build succeeds.

- [ ] **Step 2: Browser smoke**
  Start `npm run dev`, open a character sheet, and check:
  - Switching all seven tabs keeps the panel height fixed (content scrolls inside the panel).
  - Actions: weapon hit bonus and damage values are buttons that add rolls to the Roll Log; row click still opens the Info Card; properties render in Notes.
  - Character: feature rows are compact; clicking opens the Info Card with description.
  - Background: tools and languages are title case (e.g. `Thieves Tools`, not `thievesTools`).
  - Inventory: quantity +/- still works and is easier to hit; disabled at 1.

- [ ] **Step 3: Commit (if smoke revealed fixes)**
  Commit fixes to the relevant `charBox` files only.
