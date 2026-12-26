import { useState } from "react";
import { PHB_BASE_ITEMS } from "@/constants/items";
import { getItemType, type Item } from "@/types/item";

type ItemPickerProps = {
    onSelect: (name: string, item: Item) => void;
    onCustom: () => void;
    onClose: () => void;
};

const ITEMS = Object.values(PHB_BASE_ITEMS);
const ITEM_TYPES = Array.from(new Set(ITEMS.map(getItemType))).sort();

export default function ItemPicker({ onSelect, onCustom, onClose }: ItemPickerProps) {
    const [ search, setSearch ] = useState("");
    const [ typeFilter, setTypeFilter ] = useState("");
    const query = search.trim().toLowerCase();
    const filtered = ITEMS.filter((item) =>
        (typeFilter === "" || getItemType(item) === typeFilter) &&
        (!query || (item.name ?? "").toLowerCase().includes(query))
    );

    return (
        <div className="rounded-xl border border-base-300 bg-base-200/60 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold">Add PHB Item</h2>
                <div className="flex items-center gap-2">
                    <button type="button" className="btn btn-sm" onClick={ onCustom }>
                        Create Custom Item
                    </button>
                    <button type="button" className="btn btn-sm" onClick={ onClose }>
                        Close
                    </button>
                </div>
            </div>

            <div className="flex flex-wrap gap-2">
                <input
                    type="search"
                    className="input input-bordered input-sm flex-1 min-w-40"
                    placeholder="Search items..."
                    aria-label="Search items"
                    value={ search }
                    onChange={ (e) => setSearch(e.target.value) }
                />
                <select
                    className="select select-bordered select-sm"
                    aria-label="Filter by item type"
                    value={ typeFilter }
                    onChange={ (e) => setTypeFilter(e.target.value) }
                >
                    <option value="">All types</option>
                    { ITEM_TYPES.map((type) => (
                        <option key={ type } value={ type }>{ type }</option>
                    )) }
                </select>
            </div>

            <div className="max-h-64 overflow-y-auto rounded-lg border border-base-300 bg-base-100">
                { filtered.length === 0 ? (
                    <p className="p-3 text-sm text-base-content/70">No matching items.</p>
                ) : (
                    <ul className="divide-y divide-base-300">
                        { filtered.map((item) => {
                            const name = item.name ?? "";
                            return (
                                <li key={ name }>
                                    <button
                                        type="button"
                                        className="w-full text-left px-3 py-2 hover:bg-base-200 flex flex-wrap items-center justify-between gap-2"
                                        onClick={ () => onSelect(name, item) }
                                    >
                                        <span className="font-semibold">{ name }</span>
                                        <span className="text-xs text-base-content/70">
                                            { getItemType(item) }
                                            { item.weight !== undefined ? ` · ${item.weight} lb` : "" }
                                            { item.value !== undefined ? ` · ${item.value} gp` : "" }
                                        </span>
                                    </button>
                                </li>
                            );
                        }) }
                    </ul>
                ) }
            </div>
        </div>
    );
}
