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
        <div>
            <CurrencyPanel />
            <button type="button" className="btn" onClick={ () => setShowItemPicker(true) }>
                Add Item
            </button>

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

            <table style={ { width: "100%", borderCollapse: "collapse" } }>
                <thead>
                    <tr>
                        <th style={ { textAlign: "left", padding: "0.1rem", borderBottom: "1px solid #ccc" } }>Equipped</th>
                        <th style={ { textAlign: "left", padding: "0.1rem", borderBottom: "1px solid #ccc" } }>Name</th>
                        <th style={ { textAlign: "left", padding: "0.1rem", borderBottom: "1px solid #ccc" } }>Qty</th>
                        <th style={ { textAlign: "left", padding: "0.1rem", borderBottom: "1px solid #ccc" } }>Weight</th>
                        <th style={ { textAlign: "left", padding: "0.1rem", borderBottom: "1px solid #ccc" } }>Cost(GP)</th>
                        <th style={ { textAlign: "left", padding: "0.1rem", borderBottom: "1px solid #ccc" } }>Notes</th>
                        <th style={ { textAlign: "left", padding: "0.1rem", borderBottom: "1px solid #ccc" } }></th>
                    </tr>
                </thead>
                <tbody>
                    { Object.entries(character.equipment ?? {}).map(([ itemKey, item ]) => {
                        const typedItem = {
                            ...item,
                            itemType: (item as Item & { itemType?: string }).itemType || "miscellaneous"
                        } as ItemType;

                        return (
                            <tr key={ itemKey } >
                                <td style={ { padding: "0.5rem", borderBottom: "1px solid #eee" } }>
                                    { "equipped" in item ? (
                                        <input
                                            type="checkbox"
                                            aria-label={ `Equip ${item.name ?? itemKey}` }
                                            className="checkbox"
                                            checked={ !!item.equipped }
                                            onChange={ () => run({
                                                type: "setItemEquipped",
                                                key: itemKey,
                                                equipped: !item.equipped,
                                            }) }
                                        />
                                    ) : (
                                        <span style={ { color: "#999" } }>—</span>
                                    ) }
                                </td>
                                <td style={ { padding: "0.5rem", borderBottom: "1px solid #eee" } } className="cursor-pointer" onClick={ () => setFocusItem(typedItem, itemKey) }>
                                    { item.name ?? itemKey }
                                </td>
                                <td style={ { padding: "0.5rem", borderBottom: "1px solid #eee", color: "#666", fontSize: "0.95em", display: "flex", alignItems: "center", gap: "0.25rem" } }>
                                    <button
                                        type="button"
                                        style={ { padding: "0 0.4em", cursor: "pointer" } }
                                        aria-label="Decrease quantity"
                                        className="btn"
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
                                    { item.quantity !== undefined ? `x${item.quantity}` : "" }
                                    <button
                                        type="button"
                                        style={ { padding: "0 0.4em", cursor: "pointer" } }
                                        aria-label="Increase quantity"
                                        className="btn"
                                        onClick={ () => {
                                            run({
                                                type: "updateItemQuantity",
                                                key: itemKey,
                                                quantity: (item.quantity ?? 1) + 1,
                                            });
                                        } }
                                    >+</button>
                                </td>
                                <td style={ { padding: "0.5rem", borderBottom: "1px solid #eee", color: "#666", fontSize: "0.95em" } }>
                                    { item.weight !== undefined ? `${item.weight} lb` : "" }
                                </td>
                                <td style={ { padding: "0.5rem", borderBottom: "1px solid #eee", color: "#666", fontSize: "0.95em" } }>
                                    { item.value !== undefined ? `${item.value} gp` : "" }
                                </td>
                                <td style={ { padding: "0.5rem", borderBottom: "1px solid #eee", color: "#888", fontSize: "0.95em", fontStyle: "italic" } }>
                                    { item.notes || "" }
                                </td>
                                <td style={ { padding: "0.5rem", borderBottom: "1px solid #eee" } }>
                                    <button
                                        type="button"
                                        style={ { color: "#c00", background: "none", border: "none", cursor: "pointer", fontWeight: "bold" } }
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
        </div >
    );
}
