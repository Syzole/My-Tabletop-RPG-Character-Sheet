"use client";

import "@/styles/dndstyles.css";
import { useState, type InputHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { useCharacterSession } from "@/components/CharacterSessionProvider";

// Helper function are imported here
import { SkillName, skillStatMap } from "@/types/skills";
import { calculateAC, calculateInitiative } from "@/utils/character";
import { calculateSavingThrow } from "@/utils/savingThrows";
import { calculateSkillModifier } from "@/utils/skills";
import { camelCaseToTitleCase } from "@/utils/text";
import { calculateProficiencyBonus } from "@/utils/proficiency";
import { rollSavingThrow, rollSkillCheck } from "@/utils/rolls";

// Importing sub-components for the D&D character sheet
import { capitalizeFirstLetter } from "@/utils/text";
import MainBox from "@/components/charBox/mainBox";
import DeathSave from "@/components/charSheetsSubParts/DeathSave";
import Skill from "@/components/charSheetsSubParts/Skill";
import StatBox from "@/components/charSheetsSubParts/StatBox";
import StatBox2 from "@/components/charSheetsSubParts/StatBox2";
import StatRow from "@/components/charSheetsSubParts/StatRow";
import AlignmentGrid from "@/components/character/AlignmentGrid";
import RollLog from "@/components/character/RollLog";
import SheetToolbar from "@/components/character/SheetToolbar";
import LevelUpDialog from "@/components/character/LevelUpDialog";

import useFocusStore from "@/stores/FocusStore";
import FocusCol from "@/components/lib/FocusCol";
import type { TextFieldKey } from "@/types/commands";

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

	return (
		<div className="d-and-d-character-sheet container-xl mt-5 mb-5 flex flex-col">
			<SheetToolbar onLevelUp={ () => setShowLevelUp(true) } />
			<RollLog />
			{ showLevelUp && <LevelUpDialog onClose={ () => setShowLevelUp(false) } /> }

			<div className="row mb-4 flex justify-center items-center">
				<div className="col-md-3 pr-2 pl-2">
					<div className="d-and-d-page-title">D&D</div>
					<div className="d-and-d-attribute-collection char-name pr-3 pl-3">
						<DraftInput
							aria-label="Character name"
							type="text"
							value={ character.name ?? "" }
							onCommit={ (name) => run({ type: "setProfile", name }) }
						/>
					</div>
					<label
						style={ {
							width: "100%",
							textAlign: "right",
							textTransform: "uppercase",
							fontSize: "11px",
						} }
					>
						Character Name
					</label>
				</div>
				<div className="col-md-9 pr-2 pl-2 flex ">
					<div className="d-and-d-attribute-collection pr-3 pl-3">
						<div className="row pl-3 pr-3 flex w-fit">
							<div className="col-md-3 col-6 pl-0 pr-0">
								<input
									type="text"
									readOnly
									value={
										character.classes.length
											? character.classes
													.map((entry) =>
														entry.subclass
															? `${entry.class} (${entry.subclass})`
															: entry.class,
													)
													.join(" / ")
											: " " + character.level
									}
								/>
								<label>Class & Level</label>
							</div>
							<div className="col-md-3 col-6 pl-0 pr-0">
								<input
									type="text"
									readOnly
									value={ character.background?.name ?? "" }
								/>
								<label>Background</label>
							</div>
							<div className="col-md-3 col-6 pl-0 pr-0">
								<DraftInput
									aria-label="Player name"
									type="text"
									value={ character.playerName ?? "" }
									onCommit={ (playerName) => run({ type: "setProfile", playerName }) }
								/>
								<label>Player Name</label>
							</div>
						</div>
						<div className="row pl-3 pr-3 flex">
							<div className="col-md-3 col-6 pl-0 pr-0 w-72">
								<input
									type="text"
									readOnly
									value={ character.race ? character.race.name : "" }
								/>
								<label>Race</label>
							</div>
							<div className="col-md-6 col-7 pl-0 pr-0">
								<AlignmentGrid
									value={ character.alignment ?? "" }
									onChange={ (alignment) => run({ type: "setProfile", alignment }) }
								/>
								<label>Alignment</label>
							</div>
							<div className="col-md-3 col-6 pl-0 pr-0">
								<DraftInput
									aria-label="Experience points"
									type="text"
									value={ character.experiencePoints ? character.experiencePoints : 0 }
									onCommit={ (value) => {
										const parsed = Math.max(0, Math.floor(Number(value)));
										if (Number.isFinite(parsed)) {
											run({ type: "setProfile", experiencePoints: parsed });
										}
									} }
								/>
								<label>Experience Points</label>
							</div>
						</div>
					</div>
				</div>
			</div>

			<div className="grid gap-4">
				<div className="flex justify-center grow">
					<div className="col-md-4 pr-10 flex flex-col">
						<div className="row flex items-center justify-center">
							<div className="col-4 pr-6">
								<div className="d-and-d-box gray">
									<StatBox
										label="Strength"
										name="str"
										defaultValue={ character.baseStats.strength }
									/>
									<StatBox
										label="Dexterity"
										name="dex"
										defaultValue={ character.baseStats.dexterity }
									/>
									<StatBox
										label="Constitution"
										name="con"
										defaultValue={ character.baseStats.constitution }
									/>
									<StatBox
										label="Intelligence"
										name="int"
										defaultValue={ character.baseStats.intelligence }
									/>
									<StatBox
										label="Wisdom"
										name="wis"
										defaultValue={ character.baseStats.wisdom }
									/>
									<StatBox
										label="Charisma"
										name="cha"
										defaultValue={ character.baseStats.charisma }
									/>
								</div>
							</div>
							<div className="col-8">
								<StatRow
									label="Inspiration"
									name="inspiration"
									defaultValue={ character.inspiration ? "X" : "O" }
								/>
								<StatRow
									classes="rounded"
									label="Proficiency Bonus"
									name="proficiencyBonus"
									defaultValue={ calculateProficiencyBonus(character.level) }
								/>
								<div className="d-and-d-box">
									<div style={ { textAlign: "left" } }>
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
									<label
										className="d-and-d-title"
										style={ { marginTop: "10px" } }
									>
										Saving Throws
									</label>
								</div>
								<div className="d-and-d-box">
									<div style={ { textAlign: "left" } }>
										{ Object.entries(skillStatMap).map(([ skill ]) => (
											<Skill
												key={ skill }
												label={ camelCaseToTitleCase(skill) }
												targetSkill={ character.skills[ skill as SkillName ] }
												defaultValue={
													calculateSkillModifier(character, skill as SkillName)
												}
												onRoll={ (mode) =>
													addRoll(rollSkillCheck(character, skill as SkillName, mode))
												}
											/>
										)) }
									</div>
									<label
										className="d-and-d-title"
										style={ { marginTop: "10px" } }
									>
										Skills
									</label>
								</div>
							</div>
						</div>
						<div className="mt-2">
							<StatRow
								classes="rounded rounded-sides"
								label="Passive Wisdom (Perception)"
								name="passivePerception"
								defaultValue={ String(
									calculateSkillModifier(character, "perception") + 10
								) }
							/>
						</div>
						<div className="d-and-d-box d-and-d-textarea mt-4 flex flex-col grow">
							<textarea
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
								rows={ 12 }
								className="grow"
							/>
							<label className="d-and-d-title" style={ { marginTop: "10px" } }>
								Other Proficiencies & Languages
							</label>
						</div>
					</div>
					<div className="w-1/2 flex flex-col ">
						<div className="flex">
							<div className="d-and-d-box gray mr-4 flex flex-col w-2/3">
								<div className="row flex">
									<div className="col-4">
										<StatBox2
											classes="shield"
											labelTop="Armour"
											label="Class"
											name="ac"
											defaultValue={ calculateAC(character) }
										/>
									</div>
									<div className="col-4  pl-2">
										<StatBox2
											label="Initiative"
											name="init"
											defaultValue={
												calculateInitiative(character) > 0
													? "+" + calculateInitiative(character)
													: ""
											}
										/>
									</div>
									<div className="col-4 pl-2">
										<StatBox2
											label="Speed"
											name="speed"
											defaultValue={ character.speed.walk }
										/>
									</div>
								</div>
								<div
									className="d-and-d-box white"
									style={ {
										borderRadius: "8px 8px 0 0",
										marginBottom: "5px",
										paddingBottom: "5px",
									} }
								>
									<div className="d-and-d-gray-text">
										<label style={ { width: "95px" } }>Hit Point Maximum</label>
										<DraftInput
											aria-label="Hit point maximum"
											type="text"
											style={ { width: "calc(100% - 95px)" } }
											className="d-and-d-linput"
											value={ character.hitPoints ? character.hitPoints.max : "" }
											onCommit={ (value) => {
												const max = Math.max(1, Math.floor(Number(value)));
												if (Number.isFinite(max)) {
													run({ type: "setHitPoints", max });
												}
											} }
										/>
									</div>
									<DraftInput
										aria-label="Current hit points"
										type="text"
										className="d-and-d-cinput"
										value={ character.hitPoints ? character.hitPoints.current : "" }
										onCommit={ (value) => {
											const current = Math.max(0, Math.floor(Number(value)));
											if (Number.isFinite(current)) {
												run({ type: "setHitPoints", current });
											}
										} }
									/>
									<label className="d-and-d-title" style={ { marginTop: "5px" } }>
										Current Hit Points
									</label>
								</div>
								<div
									className="d-and-d-box white mb-2"
									style={ { borderRadius: "0 0 8px 8px", paddingBottom: "5px" } }
								>
									<DraftInput
										aria-label="Temporary hit points"
										type="text"
										className="d-and-d-cinput"
										value={ character.hitPoints.temporary ? character.hitPoints.temporary : 0 }
										onCommit={ (value) => {
											const temporary = Math.max(0, Math.floor(Number(value)));
											if (Number.isFinite(temporary)) {
												run({ type: "setHitPoints", temporary });
											}
										} }
									/>
									<label className="d-and-d-title" style={ { marginTop: "5px" } }>
										Temporary Hit Points
									</label>
								</div>
								<div className="mb-2 flex flex-wrap items-center gap-1">
									<label className="sr-only" htmlFor="hp-amount">Amount</label>
									<input
										id="hp-amount"
										type="number"
										min={ 0 }
										className="input input-bordered input-xs w-20"
										value={ hpAmount }
										onChange={ (event) => setHpAmount(event.target.value) }
									/>
									<button
										type="button"
										className="btn btn-xs btn-error"
										onClick={ () => run({ type: "damage", amount: hpDelta }) }
									>
										Damage
									</button>
									<button
										type="button"
										className="btn btn-xs btn-success"
										onClick={ () => run({ type: "heal", amount: hpDelta }) }
									>
										Heal
									</button>
								</div>
								<div className="row mt-1 flex">
									<div className="col-6 pr-1">
										<div
											className="d-and-d-box white mb-0"
											style={ { paddingBottom: "5px" } }
										>
											{ character.hitDice && Object.keys(character.hitDice).length > 0 ? (
												Object.entries(character.hitDice).map(([ diceType, diceData ]) => (
													<div key={ diceType } style={ { marginBottom: "8px" } }>
														<div className="d-and-d-gray-text">
															<label style={ { width: "25px" } }>Total</label>
															<DraftInput
																aria-label={ `Total ${ diceType } hit dice` }
																type="text"
																style={ { width: "calc(100% - 25px)" } }
																className="d-and-d-linput"
																value={ diceData.total }
																onCommit={ (value) => {
																	const total = Math.max(0, Math.floor(Number(value)));
																	if (Number.isFinite(total)) {
																		run({ type: "setHitDice", diceType, total });
																	}
																} }
															/>
														</div>
														<DraftInput
															aria-label={ `Used ${ diceType } hit dice` }
															type="text"
															className="d-and-d-cinput"
															value={ diceData.used }
															onCommit={ (value) => {
																const used = Math.max(0, Math.floor(Number(value)));
																if (Number.isFinite(used)) {
																	run({ type: "setHitDice", diceType, used });
																}
															} }
														/>
														<label
															className="d-and-d-title"
															style={ { marginTop: "5px" } }
														>
															Hit Dice ({ diceType })
														</label>
													</div>
												))
											) : (
												<div>
													<div className="d-and-d-gray-text">
														<label style={ { width: "25px" } }>Total</label>
														<input
															type="text"
															style={ { width: "calc(100% - 25px)" } }
															className="d-and-d-linput"
															defaultValue="0"
														/>
													</div>
													<input
														type="text"
														className="d-and-d-cinput"
														defaultValue="0"
													/>
													<label
														className="d-and-d-title"
														style={ { marginTop: "5px" } }
													>
														Hit Dice
													</label>
												</div>
											) }
										</div>
									</div>
									<div className="col-6 pl-1 flex-1 text-center">
										<div
											className="d-and-d-box white mb-0"
											style={ { paddingBottom: "5px" } }
										>
											<DeathSave
												classes="d-and-d-save-success"
												label="Successes"
												name="deathsaveSuccesses"
												value={ character.deathSaves?.successes ?? 0 }
												onChange={ (_name, successes) => {
													run({ type: "setDeathSaves", successes });
												} }
											/>
											<DeathSave
												classes="d-and-d-save-failure"
												label="Failures"
												name="deathsaveFailures"
												value={ character.deathSaves?.failures ?? 0 }
												onChange={ (_name, failures) => {
													run({ type: "setDeathSaves", failures });
												} }
											/>
											<label
												className="d-and-d-title"
												style={ { marginTop: "6px" } }
											>
												Death Saves
											</label>
										</div>
									</div>
								</div>
							</div>
							<div className="d-and-d-box gray grow flex flex-col ">
								{ ( [
									[ "personalityTraits", "Personality Traits" ],
									[ "ideals", "Ideals" ],
									[ "bonds", "Bonds" ],
									[ "flaws", "Flaws" ],
								] as [ TextFieldKey, string ][] ).map(([ field, label ], index, entries) => (
									<div
										key={ field }
										className="d-and-d-box white flex flex-col flex-1"
										style={ {
											borderRadius: index === 0
												? "8px 8px 0 0"
												: index === entries.length - 1
													? "0 0 8px 8px"
													: "0 0 0 0",
											marginBottom: index === entries.length - 1 ? "0px" : "5px",
											paddingTop: "1px",
											paddingBottom: "5px",
										} }
									>
										<DraftTextarea
											aria-label={ label }
											className="grow"
											value={ (character[ field ] ?? []).join("\n") }
											onCommit={ (text) =>
												run({
													type: "setTextField",
													field,
													value: text === "" ? [] : text.split(/\r?\n/),
												})
											}
										/>
										<label className="d-and-d-title">{ label }</label>
									</div>
								)) }
							</div>
						</div>
						<div className="">
							<MainBox />
						</div>
					</div>
				</div>
				<div>
					{ focusItem && <FocusCol /> }
				</div>
			</div>
		</div>
	);
}
