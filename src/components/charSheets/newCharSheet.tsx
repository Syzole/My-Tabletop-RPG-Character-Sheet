"use client";

import { useState, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";
import { useCharacterSession } from "@/components/CharacterSessionProvider";

// Helper function are imported here
import { SkillName, skillStatMap } from "@/types/skills";
import { calculateAC, calculateInitiative } from "@/utils/character";
import { calculateSavingThrow } from "@/utils/savingThrows";
import { calculateSkillModifier } from "@/utils/skills";
import { camelCaseToTitleCase } from "@/utils/text";
import { calculateProficiencyBonus } from "@/utils/proficiency";
import { rollAbilityCheck, rollInitiative, rollSavingThrow, rollSkillCheck } from "@/utils/rolls";
import { ALIGNMENTS } from "@/constants/alignments";

// Importing sub-components for the D&D character sheet
import { capitalizeFirstLetter } from "@/utils/text";
import MainBox from "@/components/charBox/mainBox";
import DeathSave from "@/components/charSheetsSubParts/DeathSave";
import Skill from "@/components/charSheetsSubParts/Skill";
import StatBox from "@/components/charSheetsSubParts/StatBox";
import StatBox2 from "@/components/charSheetsSubParts/StatBox2";
import StatRow from "@/components/charSheetsSubParts/StatRow";
import RollLog from "@/components/character/RollLog";
import SheetToolbar from "@/components/character/SheetToolbar";
import LevelUpDialog from "@/components/character/LevelUpDialog";

import useFocusStore from "@/stores/FocusStore";
import FocusCol from "@/components/lib/FocusCol";
import type { TextFieldKey } from "@/types/commands";

const fieldClass = "w-full rounded-md border border-base-300 bg-base-100 px-2 py-1 text-sm outline-none transition-colors focus:border-primary";

function DraftInput({
	value,
	onCommit,
	...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "defaultValue" | "onChange"> & {
	value: string | number;
	onCommit: (value: string) => void;
}) {
	const committed = String(value);
	function commit(raw: string) {
		if (raw !== committed) onCommit(raw);
	}

	return (
		<input
			key={ committed }
			{ ...props }
			defaultValue={ committed }
			onBlur={ (event) => commit(event.target.value) }
			onKeyDown={ (event) => {
				if (event.key === "Enter") commit(event.currentTarget.value);
			} }
		/>
	);
}

function DraftTextarea({
	value,
	onCommit,
	...props
}: Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "defaultValue" | "onChange"> & {
	value: string;
	onCommit: (value: string) => void;
}) {
	function commit(raw: string) {
		if (raw !== value) onCommit(raw);
	}

	return (
		<textarea
			key={ value }
			{ ...props }
			defaultValue={ value }
			onBlur={ (event) => commit(event.target.value) }
			onKeyDown={ (event) => {
				if (event.key === "Enter" && !event.shiftKey) commit(event.currentTarget.value);
			} }
		/>
	);
}

function Panel({ title, children, className }: { title?: string; children: ReactNode; className?: string }) {
	return (
		<section className={ `rounded-xl border border-base-300 bg-base-200 p-3 ${className ?? ""}` }>
			{ title ? (
				<h2 className="mb-2 text-xs font-bold uppercase tracking-widest opacity-60">{ title }</h2>
			) : null }
			{ children }
		</section>
	);
}

function Field({ label, children }: { label: string; children: ReactNode }) {
	return (
		<label className="flex flex-col gap-1">
			<span className="text-[11px] font-semibold uppercase tracking-wider opacity-60">{ label }</span>
			{ children }
		</label>
	);
}

export default function DnDCharacterStatsSheet() {
	const { record, dispatchCommand, addRoll } = useCharacterSession();
	const { focusItem } = useFocusStore();
	const character = record.character;
	const [ showLevelUp, setShowLevelUp ] = useState(false);
	const [ hpAmount, setHpAmount ] = useState("1");

	const run = (command: Parameters<typeof dispatchCommand>[0]) => {
		void dispatchCommand(command).catch(() => {});
	};

	const hpDelta = Math.max(0, Math.floor(Number(hpAmount) || 0));

	const classLine = character.classes.length
		? character.classes
			.map((entry) => entry.subclass ? `${entry.class} (${entry.subclass})` : entry.class)
			.join(" / ")
		: "";

	return (
		<div className="min-h-screen bg-base-100 text-base-content">
			<RollLog />
			{ showLevelUp && <LevelUpDialog onClose={ () => setShowLevelUp(false) } /> }

			<header className="sticky top-0 z-30 border-b border-base-300 bg-base-100/95 backdrop-blur">
				<div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-x-5 gap-y-2 px-4 py-2.5 sm:px-6">
					<div className="flex min-w-0 flex-wrap items-baseline gap-x-3">
						<DraftInput
							aria-label="Character name"
							type="text"
							className="w-44 border-b border-transparent bg-transparent text-2xl font-bold outline-none transition-colors focus:border-primary sm:w-64"
							value={ character.name ?? "" }
							onCommit={ (name) => run({ type: "setProfile", name }) }
						/>
						<span className="shrink-0 text-sm font-medium opacity-70">
							{ classLine ? `${classLine} · ` : "" }Level { character.level }
						</span>
					</div>
					<div className="hidden items-center gap-3 text-xs opacity-60 md:flex">
						<span>{ character.race ? character.race.name : "" }</span>
						{ character.background?.name ? <span>·</span> : null }
						<span>{ character.background?.name ?? "" }</span>
					</div>
					<div className="ml-auto flex items-center gap-2">
						<SheetToolbar onLevelUp={ () => setShowLevelUp(true) } />
					</div>
				</div>
			</header>

			<main className="mx-auto max-w-[1600px] px-4 py-4 sm:px-6">
				<Panel className="mb-3">
					<div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_10rem] sm:items-end">
						<Field label="Player Name">
							<DraftInput
								aria-label="Player name"
								type="text"
								className={ fieldClass }
								value={ character.playerName ?? "" }
								onCommit={ (playerName) => run({ type: "setProfile", playerName }) }
							/>
						</Field>
						<Field label="Alignment">
							<select
								aria-label="Alignment"
								className={ fieldClass }
								value={ character.alignment ?? "" }
								onChange={ (event) => run({ type: "setProfile", alignment: event.target.value }) }
							>
								<option value="">—</option>
								{ ALIGNMENTS.map((alignment) => (
									<option key={ alignment } value={ alignment }>{ alignment }</option>
								)) }
							</select>
						</Field>
						<Field label="Experience Points">
							<DraftInput
								aria-label="Experience points"
								type="text"
								className={ fieldClass }
								value={ character.experiencePoints ? character.experiencePoints : 0 }
								onCommit={ (value) => {
									const parsed = Math.max(0, Math.floor(Number(value)));
									if (Number.isFinite(parsed)) {
										run({ type: "setProfile", experiencePoints: parsed });
									}
								} }
							/>
						</Field>
					</div>
				</Panel>

				<Panel title="Ability Scores" className="mb-3">
					<div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
						<StatBox
							label="Strength"
							name="str"
							defaultValue={ character.baseStats.strength }
							onRoll={ (mode) => addRoll(rollAbilityCheck(character, "strength", mode)) }
						/>
						<StatBox
							label="Dexterity"
							name="dex"
							defaultValue={ character.baseStats.dexterity }
							onRoll={ (mode) => addRoll(rollAbilityCheck(character, "dexterity", mode)) }
						/>
						<StatBox
							label="Constitution"
							name="con"
							defaultValue={ character.baseStats.constitution }
							onRoll={ (mode) => addRoll(rollAbilityCheck(character, "constitution", mode)) }
						/>
						<StatBox
							label="Intelligence"
							name="int"
							defaultValue={ character.baseStats.intelligence }
							onRoll={ (mode) => addRoll(rollAbilityCheck(character, "intelligence", mode)) }
						/>
						<StatBox
							label="Wisdom"
							name="wis"
							defaultValue={ character.baseStats.wisdom }
							onRoll={ (mode) => addRoll(rollAbilityCheck(character, "wisdom", mode)) }
						/>
						<StatBox
							label="Charisma"
							name="cha"
							defaultValue={ character.baseStats.charisma }
							onRoll={ (mode) => addRoll(rollAbilityCheck(character, "charisma", mode)) }
						/>
					</div>
				</Panel>

				<div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
					{/* Left: saving throws and skills */}
					<div className="flex flex-col gap-3 lg:col-span-4">
						<Panel title="Saving Throws">
							<div className="grid grid-cols-2 gap-x-2 gap-y-0.5">
								{ ( [
									[ "strength", "Strength" ],
									[ "dexterity", "Dexterity" ],
									[ "constitution", "Constitution" ],
									[ "intelligence", "Intelligence" ],
									[ "wisdom", "Wisdom" ],
									[ "charisma", "Charisma" ],
								] as const ).map(([ stat, label ]) => (
									<Skill
										key={ stat }
										label={ label }
										targetSkill={ character.savingThrows[ stat ] }
										defaultValue={ String(calculateSavingThrow(character, stat)) }
										onRoll={ (mode) => addRoll(rollSavingThrow(character, stat, mode)) }
									/>
								)) }
							</div>
						</Panel>

						<Panel title="Skills">
							<div className="grid grid-cols-1 gap-x-2 gap-y-0.5 sm:grid-cols-2">
								{ Object.entries(skillStatMap).map(([ skill ]) => (
									<Skill
										key={ skill }
										label={ camelCaseToTitleCase(skill) }
										targetSkill={ character.skills[ skill as SkillName ] }
										defaultValue={ calculateSkillModifier(character, skill as SkillName) }
										onRoll={ (mode) => addRoll(rollSkillCheck(character, skill as SkillName, mode)) }
									/>
								)) }
							</div>
						</Panel>
					</div>

					{/* Center: combat */}
					<div className="flex flex-col gap-3 lg:col-span-4">
						<div className="grid grid-cols-3 gap-2">
							<StatBox2
								labelTop="Armor Class"
								name="ac"
								defaultValue={ calculateAC(character) }
							/>
							<StatBox2
								label="Initiative"
								name="init"
								defaultValue={
									calculateInitiative(character) > 0
										? "+" + calculateInitiative(character)
										: calculateInitiative(character)
								}
								onRoll={ (mode) => addRoll(rollInitiative(character, mode)) }
							/>
							<StatBox2
								label="Speed"
								name="speed"
								defaultValue={ character.speed.walk }
							/>
						</div>

						<Panel title="Hit Points">
							<div className="flex flex-col gap-3">
								<div className="flex flex-wrap items-end justify-between gap-4">
									<div className="flex flex-col gap-1">
										<span className="text-[11px] font-semibold uppercase tracking-wider opacity-60">Current HP</span>
										<DraftInput
											aria-label="Current hit points"
											type="text"
											className="w-24 border-b-2 border-base-300 bg-transparent text-4xl font-bold tabular-nums outline-none transition-colors focus:border-primary"
											value={ character.hitPoints ? character.hitPoints.current : "" }
											onCommit={ (value) => {
												const current = Math.max(0, Math.floor(Number(value)));
												if (Number.isFinite(current)) {
													run({ type: "setHitPoints", current });
												}
											} }
										/>
									</div>
									<div className="flex gap-3">
										<Field label="Max HP">
											<DraftInput
												aria-label="Hit point maximum"
												type="text"
												className={ `${fieldClass} w-16 text-center font-semibold tabular-nums` }
												value={ character.hitPoints ? character.hitPoints.max : "" }
												onCommit={ (value) => {
													const max = Math.max(1, Math.floor(Number(value)));
													if (Number.isFinite(max)) {
														run({ type: "setHitPoints", max });
													}
												} }
											/>
										</Field>
										<Field label="Temp HP">
											<DraftInput
												aria-label="Temporary hit points"
												type="text"
												className={ `${fieldClass} w-16 text-center font-semibold tabular-nums` }
												value={ character.hitPoints.temporary ? character.hitPoints.temporary : 0 }
												onCommit={ (value) => {
													const temporary = Math.max(0, Math.floor(Number(value)));
													if (Number.isFinite(temporary)) {
														run({ type: "setHitPoints", temporary });
													}
												} }
											/>
										</Field>
									</div>
								</div>
								<div className="flex flex-wrap items-center gap-2">
									<label className="sr-only" htmlFor="hp-amount">Amount</label>
									<input
										id="hp-amount"
										type="number"
										min={ 0 }
										className="input input-bordered input-sm w-20 tabular-nums"
										value={ hpAmount }
										onChange={ (event) => setHpAmount(event.target.value) }
									/>
									<button
										type="button"
										className="btn btn-sm btn-error"
										onClick={ () => run({ type: "damage", amount: hpDelta }) }
									>
										Damage
									</button>
									<button
										type="button"
										className="btn btn-sm btn-success"
										onClick={ () => run({ type: "heal", amount: hpDelta }) }
									>
										Heal
									</button>
								</div>
							</div>
						</Panel>

						<div className="grid gap-3 sm:grid-cols-2">
							<Panel title="Hit Dice">
								{ character.hitDice && Object.keys(character.hitDice).length > 0 ? (
									<div className="flex flex-col gap-2">
										{ Object.entries(character.hitDice).map(([ diceType, diceData ]) => (
											<div key={ diceType } className="flex items-center justify-between gap-3">
												<span className="text-sm font-semibold">{ diceType }</span>
												<div className="flex items-center gap-1 text-xs opacity-70">
													<span>Used</span>
													<DraftInput
														aria-label={ `Used ${ diceType } hit dice` }
														type="text"
														className={ `${fieldClass} w-12 px-1 text-center tabular-nums` }
														value={ diceData.used }
														onCommit={ (value) => {
															const used = Math.max(0, Math.floor(Number(value)));
															if (Number.isFinite(used)) {
																run({ type: "setHitDice", diceType, used });
															}
														} }
													/>
													<span className="ml-1">Total</span>
													<DraftInput
														aria-label={ `Total ${ diceType } hit dice` }
														type="text"
														className={ `${fieldClass} w-12 px-1 text-center tabular-nums` }
														value={ diceData.total }
														onCommit={ (value) => {
															const total = Math.max(0, Math.floor(Number(value)));
															if (Number.isFinite(total)) {
																run({ type: "setHitDice", diceType, total });
															}
														} }
													/>
												</div>
											</div>
										)) }
									</div>
								) : (
									<p className="text-sm opacity-60">No hit dice recorded.</p>
								) }
							</Panel>

							<Panel title="Death Saves">
								<div className="flex flex-col gap-3">
									<DeathSave
										tone="success"
										label="Successes"
										name="deathsaveSuccesses"
										value={ character.deathSaves?.successes ?? 0 }
										onChange={ (_name, successes) => {
											run({ type: "setDeathSaves", successes });
										} }
									/>
									<DeathSave
										tone="failure"
										label="Failures"
										name="deathsaveFailures"
										value={ character.deathSaves?.failures ?? 0 }
										onChange={ (_name, failures) => {
											run({ type: "setDeathSaves", failures });
										} }
									/>
								</div>
							</Panel>
						</div>

						<Panel title="At a Glance">
							<div className="flex flex-col gap-2">
								<StatRow
									label="Inspiration"
									name="inspiration"
									defaultValue={ character.inspiration ? "X" : "O" }
								/>
								<StatRow
									label="Proficiency Bonus"
									name="proficiencyBonus"
									defaultValue={ calculateProficiencyBonus(character.level) }
								/>
								<StatRow
									label="Passive Wisdom (Perception)"
									name="passivePerception"
									defaultValue={ String(calculateSkillModifier(character, "perception") + 10) }
								/>
							</div>
						</Panel>
					</div>

					{/* Right: personality and proficiencies */}
					<div className="flex flex-col gap-3 lg:col-span-4">
						<Panel title="Personality" className="flex grow flex-col">
							<div className="grid flex-1 gap-2 sm:grid-cols-2">
								{ ( [
									[ "personalityTraits", "Personality Traits" ],
									[ "ideals", "Ideals" ],
									[ "bonds", "Bonds" ],
									[ "flaws", "Flaws" ],
								] as [ TextFieldKey, string ][] ).map(([ field, label ]) => (
									<Field key={ field } label={ label }>
										<DraftTextarea
											aria-label={ label }
											rows={ 2 }
											className={ `${fieldClass} min-h-16 grow resize-none leading-relaxed` }
											value={ (character[ field ] ?? []).join("\n") }
											onCommit={ (text) =>
												run({
													type: "setTextField",
													field,
													value: text === "" ? [] : text.split(/\r?\n/),
												})
											}
										/>
									</Field>
								)) }
							</div>
						</Panel>

						<Panel title="Other Proficiencies & Languages" className="flex grow flex-col">
							<textarea
								aria-label="Other proficiencies and languages"
								value={
									character.proficiencies
										? Object.entries(character.proficiencies)
											.map(([ key, value ]) => {
												if (value instanceof Set) {
													return `${capitalizeFirstLetter(key)}: ${Array.from(value).map(capitalizeFirstLetter).join(", ") || "None"}`;
												}
												return `${capitalizeFirstLetter(key)}: ${value.length > 0 ? value : "Nothing"}`;
											})
											.join("\n------------------------------\n")
										: "Nothing"
								}
								readOnly
								rows={ 4 }
								className="grow resize-none rounded-lg border border-base-300 bg-base-100 p-2 text-xs leading-relaxed outline-none"
							/>
						</Panel>
					</div>
				</div>

				<div className="mt-3">
					<MainBox />
				</div>

				{ focusItem && <FocusCol /> }
			</main>
		</div>
	);
}
