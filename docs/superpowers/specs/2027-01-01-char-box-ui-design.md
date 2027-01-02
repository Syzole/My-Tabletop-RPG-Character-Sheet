# Character Box UI Fix — Design

## Intent
The tabbed character panel (`src/components/charBox/`) is hard to use: tabs resize/jump the page, attack and damage numbers aren't obviously rollable, tables are cramped, and background profs show raw camelCase. Make it comfortable to interact with without changing data or rules.

## Goals
- Switching tabs never changes the panel's height or shifts the page.
- Attack bonus and damage are the roll buttons in the Actions tab; no separate duplicate button column.
- Roomier, easier-to-scan tables in Actions, Spells, Inventory, and Character tabs.
- Character tab reads as a clean feature list (name/source + short description), not a squeezed 2-column table.
- Background tab renders tools and languages in title case, matching skills.

## Non-goals
- No card-based rewrite of Actions (approach B deferred).
- No behavior, command, or rule changes; no new dependencies.
- No changes to the sheet layout outside `charBox` (other than none needed).

## Approach (picked: A)
Fix in place. Keep existing component structure and DaisyUI/Tailwind styles.

## Design
- `mainBox.tsx`: tab body gets a stable, scrollable height (e.g. fixed max-height with `overflow-y-auto`, consistent across tabs) so content height doesn't move the page. Tab list stays sticky within the panel.
- `actionBox.tsx`:
  - Weapon rows: Hit/DC bonus cell and Damage cell become buttons that call the existing `rollAttack` / `rollWeaponDamage` handlers; remove the separate Attack/Damage buttons from Notes. Notes shows only properties.
  - Feature rows: damage cell is the roll button when damage exists; remove separate Roll button.
  - Spell rows: spell attack/damage rolls remain available (row click can still focus the spell); tighten so the Cast cell isn't three stacked tiny buttons where avoidable.
  - More row padding and sensible column widths/truncation; horizontal scroll only on narrow viewports.
- `spellBox.tsx`: roomier cell padding/typography; keep slot tier sections; no logic change.
- `inventoryBox.tsx`: larger quantity buttons/hit areas, roomier rows; same commands.
- `characterFeatureBox.tsx`: compact list rows (name + source/type, description clamped or small line) that still open the focus card on click; no cramped description table.
- `mainBox.tsx` BackgroundPanel: map tools and languages through `camelCaseToTitleCase` like skills.
- Panel body min-height/scroll and padding tuned so all tabs share the same footprint.

## Left to the builder
- Exact height/scroll strategy and spacing values.
- Whether spell/feature row clicks focus the item while inner roll buttons stop propagation.
