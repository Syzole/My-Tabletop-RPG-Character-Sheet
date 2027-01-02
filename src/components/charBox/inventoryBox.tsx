"use client";

import { useState } from "react";
import { Item, ItemType } from "@/types/item";
import NewItemForm from "@/components/charBox/newItemForm";
import ItemPicker from "@/components/charBox/itemPicker";
import useFocusStore from "@/stores/FocusStore";
import { useCharacterSession } from "@/components/CharacterSessionProvider";
import CurrencyPanel from "@/components/character/CurrencyPanel";

export default function InventoryBox() {
    const { record, dispatchCommand } = useCharacterSession();
    const character = record.character;
    const { setFocusItem } = useFocusStore();
    const [ showNewItemForm, setShowNewItemForm ] = useState(false);
    const [ showItemPicker, setShowItemPicker ] = useState(false);

    function run(command: Parameters<typeof dispatchCommand>[0]) {
        void dispatchCommand(command).catch(() => {});
    }

    function handleAddItem(name: string, item: Item) {
        run({ type: "addItem", name, item });
        setShowNewItemForm(false);
    }

    function handleSelectItem(name: string, item: Item) {
        run({ type: "addItem", name, item: structuredClone(item) });
    }

    if (showNewItemForm) {
        return (
            <NewItemForm
                onSave={ handleAddItem }
                onCancel={ () => setShowNewItemForm(false) }
            />
        );
    }

    return (
        <div className="flex flex-col gap-3">
            <CurrencyPanel />
            <div>
                <button type="button" className="btn btn-sm btn-primary" onClick={ () => setShowItemPicker(true) }>
                    Add Item
                </button>
            </div>

            { showItemPicker && (
                <ItemPicker
                    onSelect={ handleSelectItem }
                    onCustom={ () => {
                        setShowItemPicker(false);
                        setShowNewItemForm(true);
                    } }
                    onClose={ () => setShowItemPicker(false) }
                />
            ) }

            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                    <thead className="text-[11px] uppercase tracking-wider opacity-60">
                        <tr className="border-b border-base-300">
                            <th className="px-3 py-2.5 font-semibold">Equipped</th>
                            <th className="px-3 py-2.5 font-semibold">Name</th>
                            <th className="px-3 py-2.5 font-semibold">Qty</th>
                            <th className="px-3 py-2.5 font-semibold">Weight</th>
                            <th className="px-3 py-2.5 font-semibold">Cost (GP)</th>
                            <th className="px-3 py-2.5 font-semibold">Notes</th>
                            <th className="px-3 py-2.5" />
                        </tr>
                    </thead>
                    <tbody>
                        { Object.entries(character.equipment ?? {}).map(([ itemKey, item ]) => {
                            const typedItem = {
                                ...item,
                                itemType: (item as Item & { itemType?: string }).itemType || "miscellaneous"
                            } as ItemType;

                            return (
                                <tr key={ itemKey } className="border-b border-base-200 last:border-b-0 hover:bg-base-200/50">
                                    <td className="px-3 py-2.5">
                                        { "equipped" in item ? (
                                            <input
                                                type="checkbox"
                                                aria-label={ `Equip ${item.name ?? itemKey}` }
                                                className="checkbox checkbox-sm"
                                                checked={ !!item.equipped }
                                                onChange={ () => run({
                                                    type: "setItemEquipped",
                                                    key: itemKey,
                                                    equipped: !item.equipped,
                                                }) }
                                            />
                                        ) : (
                                            <span className="opacity-40">—</span>
                                        ) }
                                    </td>
                                    <td
                                        className="cursor-pointer px-3 py-2.5 font-medium hover:text-primary"
                                        onClick={ () => setFocusItem(typedItem, itemKey) }
                                    >
                                        { item.name ?? itemKey }
                                    </td>
                                    <td className="px-3 py-2.5">
                                        <div className="flex items-center gap-1.5 text-xs opacity-80">
                                            <button
                                                type="button"
                                                className="btn btn-ghost btn-sm px-2"
                                                aria-label="Decrease quantity"
                                                disabled={ item.quantity === 1 || item.quantity === undefined }
                                                onClick={ () => {
                                                    if (item.quantity && item.quantity > 1) {
                                                        run({
                                                            type: "updateItemQuantity",
                                                            key: itemKey,
                                                            quantity: item.quantity - 1,
                                                        });
                                                    }
                                                } }
                                            >-</button>
                                            <span className="min-w-7 text-center tabular-nums">
                                                { item.quantity !== undefined ? `x${item.quantity}` : "" }
                                            </span>
                                            <button
                                                type="button"
                                                className="btn btn-ghost btn-sm px-2"
                                                aria-label="Increase quantity"
                                                onClick={ () => {
                                                    run({
                                                        type: "updateItemQuantity",
                                                        key: itemKey,
                                                        quantity: (item.quantity ?? 1) + 1,
                                                    });
                                                } }
                                            >+</button>
                                        </div>
                                    </td>
                                    <td className="px-3 py-2.5 text-xs opacity-70">
                                        { item.weight !== undefined ? `${item.weight} lb` : "" }
                                    </td>
                                    <td className="px-3 py-2.5 text-xs opacity-70">
                                        { item.value !== undefined ? `${item.value} gp` : "" }
                                    </td>
                                    <td className="px-3 py-2.5 text-xs italic opacity-60">
                                        { item.notes || "" }
                                    </td>
                                    <td className="px-3 py-2.5">
                                        <button
                                            type="button"
                                            className="btn btn-ghost btn-xs text-error"
                                            aria-label="Remove item"
                                            onClick={ () => {
                                                if (confirm(`Are you sure you want to delete ${itemKey}?`)) {
                                                    run({ type: "removeItem", key: itemKey });
                                                }
                                            } }
                                        >✕</button>
                                    </td>
                                </tr>
                            );
                        }) }
                    </tbody>
                </table>
            </div>
        </div >
    );
}
