"use client";

import { useCharacterSession } from "@/components/CharacterSessionProvider";
import type { CurrencyKey } from "@/types/commands";

const COINS: { key: CurrencyKey; label: string }[] = [
	{ key: "copper", label: "Copper" },
	{ key: "silver", label: "Silver" },
	{ key: "electrum", label: "Electrum" },
	{ key: "gold", label: "Gold" },
	{ key: "platinum", label: "Platinum" },
];

export default function CurrencyPanel() {
	const { record, dispatchCommand } = useCharacterSession();
	const currency = record.character.currency;

	return (
		<div className="mb-3 flex flex-wrap items-end gap-2 rounded-lg border border-base-300 p-2">
			{ COINS.map(({ key, label }) => (
				<label key={ key } className="flex flex-col text-xs">
					<span className="opacity-70">{ label }</span>
					<input
						type="number"
						min={ 0 }
						className="input input-bordered input-xs w-24"
						defaultValue={ currency[ key ] ?? 0 }
						key={ `${ key }-${ currency[ key ] ?? 0 }` }
						onBlur={(event) => {
							const value = Math.max(0, Math.floor(Number(event.target.value) || 0));
							if (value === (currency[ key ] ?? 0)) return;
							void dispatchCommand({
								type: "setCurrency",
								currency: { [ key ]: value },
							}).catch(() => {});
						}}
					/>
				</label>
			)) }
		</div>
	);
}
