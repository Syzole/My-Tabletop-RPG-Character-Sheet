# PHB Base Items Converter + Inventory Picker

## Goal

Generate an app-side PHB base-item catalog from `src/private-assets/sources/items-base.json` and let the inventory panel search/pick those items to add to the current character. The generated catalog is a committed TS module, so the app never reads source JSON at runtime and works offline.

Scope: PHB (`source === "PHB"`) base items only (`items-base.json`: weapons, armor, shields, ammunition, tools, instruments, spellcasting foci). Magic items and `items.json` are later.

## Files

- `src/private-assets/scripts/convertItems.ts` (new): reads PHB `baseitem` rows, converts to our `Item` shapes, writes `src/constants/items.ts`.
- `src/constants/items.ts` (new, generated): `PHB_BASE_ITEMS: Record<string, Item>`.
- `src/components/charBox/itemPicker.tsx` (new): searchable/type-filtered picker using `PHB_BASE_ITEMS`.
- `src/components/charBox/inventoryBox.tsx` (edit): "Add Item" opens `ItemPicker`; selecting adds a clone to `character.equipment`; "Create custom item" still opens `NewItemForm`.
- `src/private-assets/scripts/smokeItems.ts` (new): assert-based smoke test for the generated catalog.
- `DESIGN.md` (edit): note the catalog + picker in the file map.

## Converter mapping

- Input rows: `baseitem` filtered to `source === "PHB"` (91 items expected). Defaults: input `src/private-assets/sources/items-base.json`, output `src/constants/items.ts`; allow optional positional input/output.
- Common fields: `name`, `source: [raw.source]`, `rarity: itemRarity.None`, `quantity: 1`, `weight`, `value: raw.value / 100` (5etools copper -> gp, rounded to 4 decimals), `description: [flattenEntriesPlain(entries)]` when non-empty.
- `M` / `R`: `Weapon`
  - `weaponType` from a name -> `Weapons` table; `category` from `weaponCategory`; `attackType` = ranged for `R`, melee for `M`.
  - `damage` parses `dmg1` (`NdN`, plus flat `"1"` as `1d1`; missing damage such as Net -> `0d0`); type maps `S/P/B` to slashing/piercing/bludgeoning.
  - `versatileDamage` from `dmg2` when present; `range` parses `"normal/long"`.
  - `properties: Set<WeaponProperties>` maps `A,F,H,L,LD,R,S,T,2H,V`; add `Range` when `range` exists.
  - `description` also carries Special entries (Lance, Net).
- `LA` / `MA` / `HA`: `Armor` (`armorClass: ac`, type light/medium/heavy, `stealthDisadvantage` if `stealth`, `strengthRequirement` from `strength`, `maxDexBonus` 2 for medium and 0 for heavy).
- `S`: `Shield` (`acBonus: ac ?? 2`; no `armorClass`/`type` so `getItemType` returns `"shield"`).
- `A`: `Consumable` (`consumableType: "ammunition"`, `effect: "Ammunition"`, quantity/uses/maxUses parsed from trailing `(N)` in the name, default 1).
- `AT` / `INS`: `Tool` (`toolType` "artisan's tools" / "musical instrument", `artisanTool` / `musicalInstrument` true).
- `SCF`: Weapon if the row has weapon stats (Staff / Wooden Staff -> `Weapons.Quarterstaff`); otherwise generic `Item` with `tags: ["Spellcasting Focus"]`.
- Unknown base-item types or unknown weapon names/property codes throw so the converter fails loudly.

Generated file: header comment with regenerate command, `import type { Item }`, `import type { WeaponProperties }`, and `export const PHB_BASE_ITEMS: Record<string, Item> = { ... }`; Sets serialize as `new Set<WeaponProperties>([...])`. Sort keys by name.

## Picker behavior

- `ItemPicker` props: `onSelect(name: string, item: Item)`, `onCustom()`, `onClose()`.
- Search input (case-insensitive name match), item-type select (`getItemType`), list rows with name + type + weight/value.
- In `InventoryBox`: keep `showNewItemForm`; add `showItemPicker`. Selecting calls `updateCharacterField("equipment", { ...character.equipment, [name]: structuredClone(item) })` and leaves the picker open so multiple items can be added; table below reflects changes.
- "Create custom item" closes the picker and opens the existing `NewItemForm`.

## Verification

1. Run converter and confirm `PHB_BASE_ITEMS` has 91 entries.
2. Run `npx tsx --tsconfig tsconfig.json src/private-assets/scripts/smokeItems.ts` (asserts Longsword/Dagger/armor/shield/ammo/tool/staff/focus/Net mappings and types).
3. Run `npm run lint` (expect clean for touched files) and `npx tsc --noEmit` (no new app errors; existing script missing-module errors remain).
