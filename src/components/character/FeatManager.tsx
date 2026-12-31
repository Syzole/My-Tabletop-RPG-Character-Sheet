"use client";

import { useMemo, useState } from "react";
import { useCharacterSession } from "@/components/CharacterSessionProvider";
import { XPHB_FEATS, XPHB_FEATS_BY_CATEGORY } from "@/constants/feats";
import type { AbilityKey, FeatAbilityOption, FeatMetadata } from "@/types/feat";
import type { Feature } from "@/types/feature";
import { toggleAbilityPick } from "@/utils/feats";

const ABILITY_LABELS: Record<AbilityKey, string> = {
	strength: "Strength",
	dexterity: "Dexterity",
	constitution: "Constitution",
	intelligence: "Intelligence",
	wisdom: "Wisdom",
	charisma: "Charisma",
};

export function getFeatMetadata(feature: Feature): FeatMetadata | undefined {
	return feature.metadata as FeatMetadata | undefined;
}

export function AbilityOptionEditor({
	options,
	value,
	onChange,
}: {
	options: FeatAbilityOption[];
	value: Partial<Record<AbilityKey, number>>;
	onChange: (picks: Partial<Record<AbilityKey, number>>) => void;
}) {
	const [ manualIndex, setManualIndex ] = useState<number | null>(null);
	const picks = value ?? {};
	const matchedIndex = options.findIndex((candidate) => {
		const entries = Object.entries(picks) as [AbilityKey, number][];
		return (
			entries.length === candidate.count &&
			entries.every(([ key, amount ]) => candidate.from.includes(key) && amount === candidate.amount)
		);
	});
	const optionIndex = manualIndex ?? (matchedIndex >= 0 ? matchedIndex : 0);
	const option = options[optionIndex] ?? options[0];
	if (!option) return null;

	const selected = option.from.filter((key) => picks[ key ] === option.amount);

	function toggleAbility(key: AbilityKey) {
		onChange(toggleAbilityPick(option, picks, key));
	}

	return (
		<div className="flex flex-col gap-1.5 text-sm">
			{ options.length > 1 && (
				<label className="flex items-center gap-2">
					<span className="opacity-70">Option</span>
					<select
						className="select select-bordered select-xs"
						value={ optionIndex }
						onChange={ (event) => {
							setManualIndex(Number(event.target.value));
							onChange({});
						} }
					>
						{ options.map((candidate, index) => (
							<option key={ index } value={ index }>
								+{ candidate.amount } to { candidate.count } ability
								{ candidate.count === 1 ? "" : " scores" }
							</option>
						)) }
					</select>
				</label>
			) }
			<div className="flex flex-wrap gap-1" role="group" aria-label="Ability choices">
				{ option.from.map((key) => (
					<button
						key={ key }
						type="button"
						className={ `btn btn-xs ${selected.includes(key) ? "btn-primary" : "btn-ghost"}` }
						aria-pressed={ selected.includes(key) }
						onClick={ () => toggleAbility(key) }
					>
						{ ABILITY_LABELS[ key ] } (+{ option.amount })
					</button>
				)) }
			</div>
			<span className="text-xs opacity-60">
				Choose { option.count } { option.count === 1 ? "ability" : "abilities" }.
			</span>
		</div>
	);
}

export default function FeatManager() {
	const { record, dispatchCommand } = useCharacterSession();
	const [ category, setCategory ] = useState<string>(Object.keys(XPHB_FEATS_BY_CATEGORY)[ 0 ] ?? "");
	const categoryFeats = useMemo(
		() => XPHB_FEATS_BY_CATEGORY[ category as keyof typeof XPHB_FEATS_BY_CATEGORY ] ?? {},
		[ category ],
	);
	const firstFeat = Object.keys(categoryFeats)[ 0 ] ?? "";
	const [ selectedFeatName, setSelectedFeatName ] = useState("");
	const selectedFeatName2 = selectedFeatName && selectedFeatName in categoryFeats ? selectedFeatName : firstFeat;
	const selectedFeat = categoryFeats[ selectedFeatName2 ];
	const metadata = selectedFeat ? getFeatMetadata(selectedFeat) : undefined;
	const [ abilityPicks, setAbilityPicks ] = useState<Partial<Record<AbilityKey, number>>>({});
	const ownedFeats = Object.entries(record.character.feats ?? {});

	const canAdd =
		!!selectedFeat &&
		(!metadata?.ability?.length ||
			Object.keys(abilityPicks).length > 0) &&
		(metadata?.repeatable === true ||
			!ownedFeats.some(([, owned]) => owned.name === selectedFeat.name));

	return (
		<div className="flex flex-col gap-4">
			<div className="rounded-lg border border-base-300 p-3">
				<h3 className="mb-2 text-sm font-semibold">Add Feat</h3>
				<div className="flex flex-wrap items-end gap-2">
					<label className="flex flex-col text-xs">
						<span className="opacity-70">Category</span>
						<select
							className="select select-bordered select-sm"
							value={ category }
							onChange={ (event) => {
								setCategory(event.target.value);
								setSelectedFeatName("");
								setAbilityPicks({});
							} }
						>
							{ Object.keys(XPHB_FEATS_BY_CATEGORY).map((entry) => (
								<option key={ entry } value={ entry }>{ entry }</option>
							)) }
						</select>
					</label>
					<label className="flex flex-col text-xs">
						<span className="opacity-70">Feat</span>
						<select
							className="select select-bordered select-sm"
							value={ selectedFeatName2 }
							onChange={ (event) => {
								setSelectedFeatName(event.target.value);
								setAbilityPicks({});
							} }
						>
							{ Object.keys(categoryFeats).map((name) => (
								<option key={ name } value={ name }>{ name }</option>
							)) }
						</select>
					</label>
				</div>
				{ selectedFeat && (
					<div className="mt-2 flex flex-col gap-2">
						<p className="text-sm">{ selectedFeat.description }</p>
						{ metadata?.ability?.length ? (
							<AbilityOptionEditor
								options={ metadata.ability }
								value={ abilityPicks }
								onChange={ setAbilityPicks }
							/>
						) : null }
						<div>
							<button
								type="button"
								className="btn btn-sm btn-primary"
								disabled={ !canAdd }
								onClick={ () => {
									if (!selectedFeat) return;
									void dispatchCommand({
										type: "addFeat",
										featName: selectedFeat.name,
										abilityPicks: metadata?.ability?.length ? abilityPicks : undefined,
									})
										.then(() => {
											setSelectedFeatName("");
											setAbilityPicks({});
										})
										.catch(() => {});
								} }
							>
								Add { selectedFeat.name }
							</button>
						</div>
					</div>
				) }
			</div>

			<div className="rounded-lg border border-base-300 p-3">
				<h3 className="mb-2 text-sm font-semibold">Owned Feats</h3>
				{ ownedFeats.length === 0 ? (
					<p className="text-sm opacity-60">No feats owned.</p>
				) : (
					<ul className="divide-y divide-base-300">
						{ ownedFeats.map(([ key, feat ]) => (
							<li key={ key } className="flex items-center justify-between gap-2 py-1.5 text-sm">
								<span>
									{ feat.name }
									{ key !== feat.name ? ` (${ key.replace(feat.name, "").trim() })` : "" }
								</span>
								<button
									type="button"
									className="btn btn-xs btn-error btn-outline"
									onClick={ () => {
										void dispatchCommand({ type: "removeFeat", featKey: key }).catch(() => {});
									} }
								>
									Remove
								</button>
							</li>
						)) }
					</ul>
				) }
			</div>
			{ Object.keys(XPHB_FEATS).length === 0 && (
				<p className="text-sm opacity-60">No feats in the catalog.</p>
			) }
		</div>
	);
}
