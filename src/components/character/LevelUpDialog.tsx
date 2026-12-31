"use client";

import { useMemo, useState } from "react";
import { useCharacterSession } from "@/components/CharacterSessionProvider";
import { AbilityOptionEditor, getFeatMetadata } from "@/components/character/FeatManager";
import { XPHB_FEATS } from "@/constants/feats";
import type { AbilityKey } from "@/types/feat";
import type { LevelUpDecisions } from "@/types/levelUp";
import { rollDie } from "@/utils/dice";
import { getLevelUpRequirements } from "@/utils/levelUp";
import { getModifier } from "@/utils/stats";

export default function LevelUpDialog({
	onClose,
}: {
	onClose: () => void;
}) {
	const { record, dispatchCommand, isBusy, error } = useCharacterSession();
	const character = record.character;

	const requirementsResult = useMemo(() => {
		try {
			return { requirements: getLevelUpRequirements(character), error: null as string | null };
		} catch (err) {
			return {
				requirements: null,
				error: err instanceof Error ? err.message : "Cannot level up",
			};
		}
	}, [ character ]);
	const requirements = requirementsResult.requirements;
	const multiclass = character.classes.length > 1;

	const [ hpMode, setHpMode ] = useState<"average" | "rolled">("average");
	const [ dieRoll, setDieRoll ] = useState<number | null>(null);
	const [ subclass, setSubclass ] = useState(() => requirements?.subclassOptions[0] ?? "");
	const [ featName, setFeatName ] = useState("Ability Score Improvement");
	const [ abilityPicks, setAbilityPicks ] = useState<Partial<Record<AbilityKey, number>>>({});
	const [ expertisePicks, setExpertisePicks ] = useState<string[]>([]);
	const [ cantrips, setCantrips ] = useState<string[]>(() => requirements?.spellPool?.currentCantrips ?? []);
	const [ leveled, setLeveled ] = useState<string[]>(() => requirements?.spellPool?.currentLeveled ?? []);

	const dialogError =
		requirementsResult.error ??
		(multiclass ? "Multiclass level-up is not supported yet." : null);
	const req = requirements;
	const averageGain = req
		? Math.max(1, Math.floor(req.hitDie / 2) + 1 + getModifier(character.baseStats.constitution))
		: 0;
	const selectedFeat = req?.requiresAsiOrFeat ? XPHB_FEATS[ featName ] : undefined;
	const selectedFeatMeta = selectedFeat ? getFeatMetadata(selectedFeat) : undefined;
	const canConfirm =
		!!req &&
		!dialogError &&
		!isBusy &&
		(req.subclassOptions.length === 0 || !!subclass) &&
		(!req.requiresAsiOrFeat ||
			(!!featName &&
				(!selectedFeatMeta?.ability?.length ||
					Object.keys(abilityPicks).length > 0))) &&
		(!req.expertiseRequired || expertisePicks.length === 2) &&
		(hpMode === "average" || dieRoll !== null);

	async function confirm() {
		if (!req) return;
		const decisions: LevelUpDecisions = {
			hp: hpMode === "average" ? { mode: "average" } : { mode: "rolled", dieRoll: dieRoll ?? 1 },
		};
		if (req.subclassOptions.length > 0 && subclass) decisions.subclass = subclass;
		if (req.requiresAsiOrFeat && featName) {
			decisions.asiOrFeat = {
				featName,
				abilityPicks: selectedFeatMeta?.ability?.length ? abilityPicks : undefined,
			};
		}
		if (req.expertiseRequired) decisions.expertise = expertisePicks;
		if (req.spellPool) decisions.spells = { cantrips, leveled };
		try {
			await dispatchCommand({ type: "levelUp", decisions });
			onClose();
		} catch {
			// Error is shown in the dialog from session state.
		}
	}

	return (
		<div
			className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/50 p-4"
			role="dialog"
			aria-modal="true"
			aria-label="Level Up"
		>
			<div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-lg bg-base-100 p-4 shadow-xl">
				<div className="mb-3 flex items-center justify-between">
					<h2 className="text-lg font-bold">
						{ req ? `Level Up to ${ req.newLevel } (${ req.className })` : "Level Up" }
					</h2>
					<button type="button" className="btn btn-sm btn-ghost" onClick={ onClose }>
						Close
					</button>
				</div>

				{ dialogError ? (
					<p role="alert" className="text-sm text-error">{ dialogError }</p>
				) : req ? (
					<div className="flex flex-col gap-4">
						{ error && (
							<div role="alert" className="alert alert-error py-1 text-sm">
								<span>{ error }</span>
							</div>
						) }

						<section>
							<h3 className="mb-1 text-sm font-semibold">Hit Points</h3>
							<p className="mb-2 text-xs opacity-70">
								Hit die d{ req.hitDie }; average gain { averageGain }.
							</p>
							<div className="flex flex-wrap items-center gap-2">
								<button
									type="button"
									className={ `btn btn-sm ${ hpMode === "average" ? "btn-primary" : "btn-outline" }` }
									aria-pressed={ hpMode === "average" }
									onClick={ () => setHpMode("average") }
								>
									Average (+{ averageGain })
								</button>
								<button
									type="button"
									className={ `btn btn-sm ${ hpMode === "rolled" ? "btn-primary" : "btn-outline" }` }
									aria-pressed={ hpMode === "rolled" }
									onClick={ () => setHpMode("rolled") }
								>
									Roll d{ req.hitDie }
								</button>
								{ hpMode === "rolled" && (
									<>
										<button
											type="button"
											className="btn btn-sm btn-outline"
											onClick={ () => setDieRoll(rollDie(req.hitDie)) }
										>
											Roll
										</button>
										<span>{ dieRoll === null ? "Not rolled" : `Rolled ${ dieRoll }` }</span>
									</>
								) }
							</div>
						</section>

						{ req.subclassOptions.length > 0 && (
							<section>
								<h3 className="mb-1 text-sm font-semibold">Subclass</h3>
								<select
									aria-label="Subclass"
									className="select select-bordered select-sm"
									value={ subclass }
									onChange={ (event) => setSubclass(event.target.value) }
								>
									{ req.subclassOptions.map((option) => (
										<option key={ option } value={ option }>{ option }</option>
									)) }
								</select>
							</section>
						) }

						{ req.requiresAsiOrFeat && (
							<section>
								<h3 className="mb-1 text-sm font-semibold">Ability Score Improvement or Feat</h3>
								<select
									aria-label="Feat"
									className="select select-bordered select-sm"
									value={ featName }
									onChange={ (event) => {
										setFeatName(event.target.value);
										setAbilityPicks({});
									} }
								>
									{ Object.keys(XPHB_FEATS).map((name) => (
										<option key={ name } value={ name }>{ name }</option>
									)) }
								</select>
								{ selectedFeatMeta?.ability?.length ? (
									<div className="mt-2">
										<AbilityOptionEditor
											options={ selectedFeatMeta.ability }
											value={ abilityPicks }
											onChange={ setAbilityPicks }
										/>
									</div>
								) : null }
							</section>
						) }

						{ req.expertiseRequired && (
							<section>
								<h3 className="mb-1 text-sm font-semibold">Expertise (choose 2)</h3>
								<div className="flex flex-wrap gap-2">
									{ req.expertiseCandidates.map((candidate) => {
										const checked = expertisePicks.includes(candidate);
										return (
											<label key={ candidate } className="flex items-center gap-1 text-sm">
												<input
													type="checkbox"
													className="checkbox checkbox-sm"
													checked={ checked }
													onChange={ () => {
														setExpertisePicks((prev) => {
															if (prev.includes(candidate)) {
																return prev.filter((entry) => entry !== candidate);
															}
															if (prev.length >= 2) return prev;
															return [ ...prev, candidate ];
														});
													} }
												/>
												{ candidate }
											</label>
										);
									}) }
								</div>
							</section>
						) }

						{ req.spellPool && (
							<section className="flex flex-col gap-2">
								<h3 className="text-sm font-semibold">Spells</h3>
								<div>
									<p className="text-xs opacity-70">Cantrips</p>
									<div className="flex flex-wrap gap-2">
										{ Object.keys(req.spellPool.cantrips).map((name) => (
											<label key={ name } className="flex items-center gap-1 text-sm">
												<input
													type="checkbox"
													className="checkbox checkbox-sm"
													checked={ cantrips.includes(name) }
													onChange={ () =>
														setCantrips((prev) =>
															prev.includes(name)
																? prev.filter((entry) => entry !== name)
																: [ ...prev, name ],
														)
													}
												/>
												{ name }
											</label>
										)) }
									</div>
								</div>
								<div>
									<p className="text-xs opacity-70">1st-level spells</p>
									<div className="flex flex-wrap gap-2">
										{ Object.keys(req.spellPool.leveled).map((name) => (
											<label key={ name } className="flex items-center gap-1 text-sm">
												<input
													type="checkbox"
													className="checkbox checkbox-sm"
													checked={ leveled.includes(name) }
													onChange={ () =>
														setLeveled((prev) =>
															prev.includes(name)
																? prev.filter((entry) => entry !== name)
																: [ ...prev, name ],
														)
													}
												/>
												{ name }
											</label>
										)) }
									</div>
								</div>
							</section>
						) }

						{ req.upcomingFeatureNames.length > 0 && (
							<section>
								<h3 className="mb-1 text-sm font-semibold">Upcoming Features</h3>
								<ul className="list-disc pl-5 text-sm">
									{ req.upcomingFeatureNames.map((name) => (
										<li key={ name }>{ name }</li>
									)) }
								</ul>
							</section>
						) }

						<div className="flex justify-end gap-2">
							<button type="button" className="btn btn-sm btn-ghost" onClick={ onClose }>
								Cancel
							</button>
							<button
								type="button"
								className="btn btn-sm btn-primary"
								disabled={ !canConfirm }
								onClick={ () => void confirm() }
							>
								{ isBusy ? "Leveling..." : "Confirm Level Up" }
							</button>
						</div>
					</div>
				) : null }
			</div>
		</div>
	);
}
