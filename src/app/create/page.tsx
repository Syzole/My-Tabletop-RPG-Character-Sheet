"use client";

import React, { useMemo, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ALIGNMENTS } from "@/constants/alignments";
import {
	BACKGROUND_OPTIONS,
	CUSTOM_BACKGROUND_KEY,
	type BackgroundSelectionKey,
} from "@/constants/backgrounds";
import {
	CLASS_FEATURE_MAP,
	CLASS_SPELL_PICK_OPTIONS,
	CLASS_STARTING_INFO,
	CLASS_SUBCLASS_LEVEL,
	DRACONIC_ANCESTORS,
	SUBCLASS_FEATURE_MAP,
} from "@/constants/classData";
import { species as SPECIES_DATA } from "@/private-assets/data/species";
import { getWebCharacterRepository } from "@/storage";
import { DEV_USER_ID } from "@/types/characterRecord";
import type { Character } from "@/types/character";
import type { ChoiceOption } from "@/types/class";
import type { SkillName } from "@/types/skills";
import type { Spell } from "@/types/spell";
import { defaultStats } from "@/types/stats";
import { calculateAC } from "@/utils/character";
import { calculateProficiencyBonus } from "@/utils/proficiency";
import {
	createCharacter,
	type CreateCharacterInput,
	type HpMode,
} from "@/utils/createCharacter";
import { calculateSavingThrow } from "@/utils/savingThrows";
import { calculateSkillModifier } from "@/utils/skills";
import { camelCaseToTitleCase } from "@/utils/text";
import { getModifier } from "@/utils/stats";

const CLASS_OPTIONS = Object.keys(CLASS_FEATURE_MAP).sort();
const STAT_FIELDS = [
	["strength", "Strength"],
	["dexterity", "Dexterity"],
	["constitution", "Constitution"],
	["intelligence", "Intelligence"],
	["wisdom", "Wisdom"],
	["charisma", "Charisma"],
] as const;
const SAVE_FIELDS = [
	["strength", "STR"],
	["dexterity", "DEX"],
	["constitution", "CON"],
	["intelligence", "INT"],
	["wisdom", "WIS"],
	["charisma", "CHA"],
] as const;

function formatModifier(value: number): string {
	return value >= 0 ? `+${value}` : `${value}`;
}

function describeChoiceOption(optionName: string, option: ChoiceOption): string {
	const keys = "grants" in option ? Object.keys(option.grants) : (option.keys ?? []);
	if (keys.length === 0) return "";
	return keys.map(camelCaseToTitleCase).join(", ");
}

function toggleLimitedSelection(
	setSelections: React.Dispatch<React.SetStateAction<string[]>>,
	value: string,
	max: number,
) {
	setSelections((prev) => {
		if (prev.includes(value)) return prev.filter((entry) => entry !== value);
		if (prev.length >= max) return prev;
		return [...prev, value];
	});
}

function Section({
	title,
	hint,
	children,
}: {
	title: string;
	hint?: ReactNode;
	children: ReactNode;
}) {
	return (
		<section className="rounded-xl border border-base-300 bg-base-200/40 p-5 sm:p-6">
			<div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
				<h2 className="text-lg font-semibold">{title}</h2>
				{hint && <span className="text-xs tabular-nums opacity-60">{hint}</span>}
			</div>
			{children}
		</section>
	);
}

function Field({
	label,
	className = "",
	children,
}: {
	label: string;
	className?: string;
	children: ReactNode;
}) {
	return (
		<label className={`flex flex-col gap-1.5 ${className}`}>
			<span className="text-sm font-medium opacity-80">{label}</span>
			{children}
		</label>
	);
}

function PickChip({
	selected,
	disabled,
	onClick,
	label,
	description,
}: {
	selected: boolean;
	disabled?: boolean;
	onClick: () => void;
	label: ReactNode;
	description?: ReactNode;
}) {
	return (
		<button
			type="button"
			onClick={onClick}
			disabled={disabled}
			aria-pressed={selected}
			className={`flex min-h-11 w-full items-center gap-3 rounded-lg border px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-40 ${
				selected
					? "border-primary bg-primary/15"
					: "border-base-300 bg-base-100/50 hover:border-base-content/25 hover:bg-base-100"
			}`}
		>
			<span
				aria-hidden
				className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] leading-none ${
					selected
						? "border-primary bg-primary text-primary-content"
						: "border-base-content/30"
				}`}
			>
				{selected ? "✓" : ""}
			</span>
			<span className="min-w-0 flex-1">
				<span className="block truncate text-sm font-medium">{label}</span>
				{description && (
					<span className="block truncate text-xs opacity-60">{description}</span>
				)}
			</span>
		</button>
	);
}

function SpellPicker({
	title,
	spells,
	selected,
	max,
	onToggle,
}: {
	title: string;
	spells: Record<string, Spell>;
	selected: string[];
	max: number;
	onToggle: (name: string) => void;
}) {
	return (
		<div className="flex flex-col gap-2">
			<div className="flex items-baseline justify-between gap-3">
				<h3 className="text-sm font-medium">{title}</h3>
				<span className="text-xs tabular-nums opacity-60">
					{selected.length} / {max} chosen
				</span>
			</div>
			<div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
				{Object.keys(spells)
					.sort()
					.map((name) => {
						const spell = spells[name];
						const checked = selected.includes(name);
						const damage = spell.damage
							? `${spell.damage.diceCount}d${spell.damage.diceValue}${
									spell.damage.type ? ` ${spell.damage.type}` : ""
								}`
							: null;
						const meta = [spell.school, damage].filter(Boolean).join(" · ");
						return (
							<PickChip
								key={name}
								selected={checked}
								disabled={!checked && selected.length >= max}
								onClick={() => onToggle(name)}
								label={name}
								description={meta}
							/>
						);
					})}
			</div>
		</div>
	);
}

function CharacterPreview({ character }: { character: Character | null }) {
	if (!character) {
		return (
			<p className="rounded-lg border border-dashed border-base-300 p-5 text-sm opacity-70">
				Fill in the form and a summary of your character will appear here.
			</p>
		);
	}

	const activeSkills = (Object.keys(character.skills) as SkillName[]).filter(
		(skill) => character.skills[skill].proficient !== "none",
	);
	const spellEntries = Object.values(character.spellcasting?.spells ?? {});
	const cantrips = spellEntries
		.map((entry) => entry.spell)
		.filter((spell) => spell.level === 0)
		.sort((a, b) => a.name.localeCompare(b.name));
	const firstLevelSpells = spellEntries
		.map((entry) => entry.spell)
		.filter((spell) => spell.level === 1)
		.sort((a, b) => a.name.localeCompare(b.name));
	const slots = Object.entries(character.spellcasting?.leveledSlots ?? {});
	const items = Object.values(character.equipment);
	const dragonSelection = character.features?.["Draconic Bloodline"]?.selection;
	const dragon = dragonSelection ? Array.from(dragonSelection)[0] : undefined;
	const dragonDamage = dragon ? DRACONIC_ANCESTORS[dragon] : undefined;

	return (
		<div className="flex flex-col">
			<div className="flex items-center gap-3">
				<div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/15 text-lg font-bold text-primary ring-1 ring-primary/30">
					{(character.name || "?").charAt(0).toUpperCase()}
				</div>
				<div className="min-w-0">
					<p className="truncate text-lg font-semibold leading-tight">{character.name}</p>
					<p className="text-sm leading-snug opacity-70">
						{character.race.name} ·{" "}
						{character.classes
							.map((entry) =>
								entry.subclass ? `${entry.class} (${entry.subclass})` : entry.class,
							)
							.join(" / ")}{" "}
						· Level {character.level}
					</p>
					{character.playerName && (
						<p className="truncate text-xs opacity-55">Played by {character.playerName}</p>
					)}
				</div>
			</div>

			<p className="mt-2 text-xs opacity-60">
				{character.background.name} · {character.alignment}
			</p>

			<dl className="mt-4 grid grid-cols-4 gap-2">
				{[
					["HP", String(character.hitPoints.max)],
					["AC", String(calculateAC(character))],
					["Speed", `${character.speed.walk} ft`],
					["Prof", formatModifier(calculateProficiencyBonus(character.level))],
				].map(([label, value]) => (
					<div
						key={label}
						className="rounded-lg bg-base-100/70 px-2 py-2 text-center ring-1 ring-base-300/70"
					>
						<dt className="text-[11px] opacity-60">{label}</dt>
						<dd className="text-sm font-semibold tabular-nums leading-tight">{value}</dd>
					</div>
				))}
			</dl>

			<div className="mt-4">
				<h3 className="text-xs font-semibold opacity-60">Saving throws</h3>
				<div className="mt-1.5 grid grid-cols-3 gap-x-3 gap-y-1 text-sm">
					{SAVE_FIELDS.map(([key, label]) => {
						const proficient = character.savingThrows[key] === "proficient";
						return (
							<div
								key={key}
								className={`flex justify-between gap-1 ${
									proficient ? "font-semibold" : "opacity-50"
								}`}
							>
								<span>{label}</span>
								<span className="tabular-nums">
									{formatModifier(calculateSavingThrow(character, key))}
								</span>
							</div>
						);
					})}
				</div>
			</div>

			{activeSkills.length > 0 && (
				<div className="mt-4">
					<h3 className="text-xs font-semibold opacity-60">Skills</h3>
					<ul className="mt-1.5 flex flex-col gap-1 text-sm">
						{activeSkills.map((skill) => {
							const expertise = character.skills[skill].proficient === "expertise";
							return (
								<li key={skill} className="flex items-baseline justify-between gap-2">
									<span className="flex min-w-0 items-center gap-1.5">
										<span className="truncate">{camelCaseToTitleCase(skill)}</span>
										{expertise && (
											<span className="shrink-0 rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-medium text-primary">
												expertise
											</span>
										)}
									</span>
									<span className="tabular-nums">
										{formatModifier(calculateSkillModifier(character, skill))}
									</span>
								</li>
							);
						})}
					</ul>
				</div>
			)}

			{dragon && (
				<p className="mt-4 rounded-lg bg-base-100/60 px-3 py-2 text-xs ring-1 ring-base-300/60">
					Dragon ancestor: <span className="font-medium">{dragon}</span>
					{dragonDamage ? ` (${dragonDamage})` : ""}
				</p>
			)}

			{(cantrips.length > 0 || firstLevelSpells.length > 0) && (
				<div className="mt-4">
					<h3 className="text-xs font-semibold opacity-60">Spells</h3>
					{cantrips.length > 0 && (
						<p className="mt-1.5 text-sm">
							<span className="opacity-60">Cantrips: </span>
							{cantrips.map((spell) => spell.name).join(", ")}
						</p>
					)}
					{firstLevelSpells.length > 0 && (
						<p className="mt-1 text-sm">
							<span className="opacity-60">1st level: </span>
							{firstLevelSpells.map((spell) => spell.name).join(", ")}
						</p>
					)}
					{slots.length > 0 && (
						<p className="mt-1 text-xs opacity-60">
							Slots:{" "}
							{slots
								.map(([level, slot]) => `level ${level} ×${(slot as { max: number }).max}`)
								.join(" · ")}
						</p>
					)}
				</div>
			)}

			{items.length > 0 && (
				<div className="mt-4">
					<h3 className="text-xs font-semibold opacity-60">Equipment</h3>
					<div className="mt-1.5 flex max-h-36 flex-wrap gap-1.5 overflow-y-auto pr-1">
						{items.map((item, index) => (
							<span
								key={`${item.name}-${index}`}
								className="rounded-md bg-base-100/70 px-2 py-0.5 text-xs ring-1 ring-base-300/60"
							>
								{item.name}
								{(item.quantity ?? 1) > 1 ? ` ×${item.quantity}` : ""}
							</span>
						))}
					</div>
				</div>
			)}
		</div>
	);
}

export default function CreateCharacterPage() {
	const router = useRouter();

	const [name, setName] = useState("");
	const [playerName, setPlayerName] = useState("");
	const [speciesName, setSpeciesName] = useState("Human");
	const [subspecies, setSubspecies] = useState("");
	const [className, setClassName] = useState(() => CLASS_OPTIONS[0] ?? "");
	const [subclass, setSubclass] = useState("");
	const [level, setLevel] = useState(1);
	const [backgroundKey, setBackgroundKey] = useState<BackgroundSelectionKey>(
		BACKGROUND_OPTIONS[0]?.key ?? CUSTOM_BACKGROUND_KEY,
	);
	const [customBackgroundName, setCustomBackgroundName] = useState("");
	const [alignment, setAlignment] = useState("True Neutral");
	const [baseStats, setBaseStats] = useState({ ...defaultStats });
	const [selectedSkills, setSelectedSkills] = useState<SkillName[]>([]);
	const [classEquipmentSelections, setClassEquipmentSelections] = useState<Record<number, string>>({});
	const [expertiseSelections, setExpertiseSelections] = useState<string[]>([]);
	const [dragonAncestor, setDragonAncestor] = useState("");
	const [selectedCantrips, setSelectedCantrips] = useState<string[]>([]);
	const [selectedSpells, setSelectedSpells] = useState<string[]>([]);
	const [hpMode, setHpMode] = useState<HpMode>("average");
	const [manualHpByLevel, setManualHpByLevel] = useState<number[]>([]);
	const [error, setError] = useState<string | null>(null);

	const speciesOptions = useMemo(() => Object.keys(SPECIES_DATA).sort(), []);
	const subspeciesOptions = useMemo(() => {
		const subspeciesMap = SPECIES_DATA[speciesName]?.subspecies;
		return subspeciesMap ? Object.keys(subspeciesMap).sort() : [];
	}, [speciesName]);
	const classStartingInfo = CLASS_STARTING_INFO[className];
	const safeLevel = Number.isFinite(level) ? Math.min(20, Math.max(1, Math.round(level))) : 1;
	const extraHpLevels = Math.max(0, safeLevel - 1);

	const subclassOptions = useMemo(() => {
		const map = SUBCLASS_FEATURE_MAP[className];
		return map ? Object.keys(map).sort() : [];
	}, [className]);
	const subclassUnlockLevel = CLASS_SUBCLASS_LEVEL[className] ?? 1;
	const subclassAvailable =
		subclassOptions.length > 0 && safeLevel >= subclassUnlockLevel;
	const spellPickOptions = CLASS_SPELL_PICK_OPTIONS[className];
	const hasThievesTools =
		classStartingInfo?.toolProficiencies.has("thieves' tools") ?? false;
	const expertiseOptions = [
		...selectedSkills,
		...(hasThievesTools ? ["thieves' tools"] : []),
	];
	const automaticEquipmentNames = classStartingInfo
		? Object.entries(classStartingInfo.startingEquipment.automatic).map(([key, choice]) => {
				const total = choice.items.reduce(
					(sum, item) => sum + ("quantity" in item && typeof item.quantity === "number" ? item.quantity : 1),
					0,
				);
				return total > 1 ? `${key} ×${total}` : key;
			})
		: [];

	function buildInput(): CreateCharacterInput {
		return {
			name,
			playerName,
			speciesName,
			subspecies: subspecies || undefined,
			classDisplayName: className.trim(),
			subclass: subclassAvailable ? subclass || undefined : undefined,
			level: safeLevel,
			backgroundKey,
			background: customBackgroundName,
			alignment,
			baseStats,
			selectedSkills,
			classEquipmentSelections,
			expertiseSelections: className === "Rogue" ? expertiseSelections : undefined,
			dragonAncestor:
				subclassAvailable && subclass === "Draconic Bloodline" ? dragonAncestor : undefined,
			selectedCantrips: spellPickOptions ? selectedCantrips : undefined,
			selectedSpells: spellPickOptions ? selectedSpells : undefined,
			hpMode,
			manualHpByLevel: manualHpByLevel.slice(0, extraHpLevels),
		};
	}

	let preview: Character | null = null;
	if (className.trim()) {
		try {
			preview = createCharacter(buildInput());
		} catch {
			preview = null;
		}
	}

	function toggleSkill(skill: SkillName) {
		if (!classStartingInfo) return;
		setExpertiseSelections((prev) => prev.filter((entry) => entry !== skill));
		setSelectedSkills((prev) => {
			if (prev.includes(skill)) return prev.filter((entry) => entry !== skill);
			if (prev.length >= classStartingInfo.skillProficiencies.choose) return prev;
			return [...prev, skill];
		});
	}

	async function handleSubmit(e: FormEvent) {
		e.preventDefault();
		setError(null);
		try {
			if (!className.trim()) {
				setError("Choose a class.");
				return;
			}
			if (classStartingInfo) {
				const requiredSkillCount = classStartingInfo.skillProficiencies.choose;
				if (selectedSkills.length !== requiredSkillCount) {
					setError(`Choose ${requiredSkillCount} skill proficiencies.`);
					return;
				}
				const missingEquipment = classStartingInfo.startingEquipment.choices.some(
					(choiceGroup, index) => choiceGroup.choose === 1 && !classEquipmentSelections[index],
				);
				if (missingEquipment) {
					setError("Choose all required class starting equipment.");
					return;
				}
				const unsupportedMultiChoice = classStartingInfo.startingEquipment.choices.some(
					(choiceGroup) => choiceGroup.choose !== 1,
				);
				if (unsupportedMultiChoice) {
					setError("This class has multi-pick equipment choices that are not supported yet.");
					return;
				}
			}
			if (subclassAvailable) {
				if (!subclass) {
					setError("Choose a subclass.");
					return;
				}
				if (
					subclass === "Draconic Bloodline" &&
					(!dragonAncestor || !(dragonAncestor in DRACONIC_ANCESTORS))
				) {
					setError("Choose a dragon ancestor.");
					return;
				}
			}
			if (className === "Rogue") {
				if (
					expertiseSelections.length !== 2 ||
					expertiseSelections.some((pick) => !expertiseOptions.includes(pick))
				) {
					setError(
						"Choose 2 Expertise proficiencies from your selected skills or thieves' tools.",
					);
					return;
				}
			}
			if (spellPickOptions) {
				if (selectedCantrips.length !== spellPickOptions.cantripCount) {
					setError(`Choose ${spellPickOptions.cantripCount} ${className} cantrips.`);
					return;
				}
				if (selectedSpells.length !== spellPickOptions.leveledCount) {
					setError(`Choose ${spellPickOptions.leveledCount} 1st-level ${className} spells.`);
					return;
				}
			}
			const char = createCharacter(buildInput());
			const record = await getWebCharacterRepository().create(DEV_USER_ID, char);
			router.push(`/character/${record.id}`);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Could not create character.");
		}
	}

	if (CLASS_OPTIONS.length === 0) {
		return (
			<div className="container mx-auto max-w-lg px-4 py-10">
				<p className="mb-4">No migrated classes in CLASS_FEATURE_MAP. Run:</p>
				<code className="block rounded bg-base-200 p-3 text-sm">npm run convert:class</code>
				<Link href="/" className="btn btn-ghost mt-6 inline-block">
					Back
				</Link>
			</div>
		);
	}

	return (
		<div className="container mx-auto max-w-6xl px-4 py-8 lg:py-10">
			<header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-base-300 pb-6">
				<div>
					<h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Create a character</h1>
					<p className="mt-2 max-w-2xl text-base opacity-70">
						Choose what makes your adventurer, pick their skills, spells, and gear, and
						watch the sheet fill in as you go.
					</p>
				</div>
				<Link href="/" className="btn btn-ghost btn-sm">
					Back to sheet
				</Link>
			</header>

			<form className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_350px]" onSubmit={handleSubmit}>
				<div className="flex min-w-0 flex-col gap-5">
					<Section title="Identity" hint="Name, people, and outlook">
						<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
							<Field label="Character name">
								<input
									className="input input-bordered w-full"
									value={name}
									onChange={(e) => setName(e.target.value)}
									required
									autoComplete="off"
								/>
							</Field>
							<Field label="Player name">
								<input
									className="input input-bordered w-full"
									value={playerName}
									onChange={(e) => setPlayerName(e.target.value)}
									autoComplete="off"
								/>
							</Field>
							<Field label="Species">
								<select
									className="select select-bordered w-full"
									value={speciesName}
									onChange={(e) => {
										setSpeciesName(e.target.value);
										setSubspecies("");
									}}
								>
									{speciesOptions.map((n) => (
										<option key={n} value={n}>
											{n}
										</option>
									))}
								</select>
							</Field>
							{subspeciesOptions.length > 0 && (
								<Field label="Subspecies">
									<select
										className="select select-bordered w-full"
										value={subspecies}
										onChange={(e) => setSubspecies(e.target.value)}
									>
										<option value="">None</option>
										{subspeciesOptions.map((n) => (
											<option key={n} value={n}>
												{n}
											</option>
										))}
									</select>
								</Field>
							)}
							<Field label="Background">
								<select
									className="select select-bordered w-full"
									value={backgroundKey}
									onChange={(e) =>
										setBackgroundKey(e.target.value as BackgroundSelectionKey)
									}
								>
									{BACKGROUND_OPTIONS.map((option) => (
										<option key={option.key} value={option.key}>
											{option.label}
										</option>
									))}
								</select>
							</Field>
							{backgroundKey === CUSTOM_BACKGROUND_KEY && (
								<Field label="Custom background name" className="sm:col-span-2">
									<input
										className="input input-bordered w-full"
										value={customBackgroundName}
										onChange={(e) => setCustomBackgroundName(e.target.value)}
										placeholder="Optional"
									/>
								</Field>
							)}
							<Field label="Alignment">
								<select
									className="select select-bordered w-full"
									value={alignment}
									onChange={(e) => setAlignment(e.target.value)}
								>
									{ALIGNMENTS.map((option) => (
										<option key={option} value={option}>
											{option}
										</option>
									))}
								</select>
							</Field>
						</div>
					</Section>

					<Section title="Class" hint={spellPickOptions ? "Spellcaster" : undefined}>
						<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
							<Field label="Class">
								<select
									className="select select-bordered w-full"
									value={className}
									onChange={(e) => {
										setClassName(e.target.value);
										setSubclass("");
										setSelectedSkills([]);
										setClassEquipmentSelections({});
										setExpertiseSelections([]);
										setDragonAncestor("");
										setSelectedCantrips([]);
										setSelectedSpells([]);
									}}
								>
									{CLASS_OPTIONS.map((c) => (
										<option key={c} value={c}>
											{c}
										</option>
									))}
								</select>
							</Field>
							<Field label="Level">
								<input
									type="number"
									min={1}
									max={20}
									className="input input-bordered w-full"
									value={level}
									onChange={(e) => {
										const next = Number(e.target.value);
										setLevel(
											Number.isFinite(next)
												? Math.max(1, Math.min(20, Math.round(next)))
												: 1,
										);
									}}
								/>
							</Field>
							{subclassAvailable && (
								<Field label="Subclass">
									<select
										className="select select-bordered w-full"
										value={subclass}
										onChange={(e) => {
											setSubclass(e.target.value);
											setDragonAncestor("");
										}}
										required
									>
										<option value="">Choose subclass…</option>
										{subclassOptions.map((s) => (
											<option key={s} value={s}>
												{s}
											</option>
										))}
									</select>
								</Field>
							)}
							{subclassAvailable && subclass === "Draconic Bloodline" && (
								<Field label="Dragon ancestor">
									<select
										className="select select-bordered w-full"
										value={dragonAncestor}
										onChange={(e) => setDragonAncestor(e.target.value)}
										required
									>
										<option value="">Choose dragon ancestor…</option>
										{Object.entries(DRACONIC_ANCESTORS).map(([dragon, damageType]) => (
											<option key={dragon} value={dragon}>
												{dragon} ({damageType})
											</option>
										))}
									</select>
								</Field>
							)}
						</div>
						{subclassOptions.length > 0 && !subclassAvailable && (
							<p className="mt-3 text-xs opacity-60">
								Subclass unlocks at level {subclassUnlockLevel}.
							</p>
						)}
					</Section>

					<Section title="Ability scores" hint="Values 1–20">
						<div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
							{STAT_FIELDS.map(([key, label]) => {
								const value = Number.isFinite(baseStats[key]) ? baseStats[key] : 10;
								return (
									<label
										key={key}
										className="flex flex-col gap-1.5 rounded-lg border border-base-300 bg-base-100/50 p-3"
									>
										<span className="flex items-baseline justify-between gap-2">
											<span className="text-sm font-medium opacity-80">{label}</span>
											<span className="text-xs font-semibold tabular-nums text-primary">
												{formatModifier(getModifier(value))}
											</span>
										</span>
										<input
											type="number"
											min={1}
											max={20}
											className="input input-bordered input-sm w-full"
											value={baseStats[key]}
											onChange={(e) =>
												setBaseStats((prev) => ({
													...prev,
													[key]: Number(e.target.value),
												}))
											}
										/>
									</label>
								);
							})}
						</div>
					</Section>

					{classStartingInfo ? (
						<>
							<Section
								title="Class skills"
								hint={`${selectedSkills.length} / ${classStartingInfo.skillProficiencies.choose} chosen`}
							>
								<p className="mb-3 text-sm opacity-70">
									Choose {classStartingInfo.skillProficiencies.choose} skills. Saving throws,
									armor, weapon, and tool proficiencies are applied automatically.
								</p>
								<div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
									{Array.from(classStartingInfo.skillProficiencies.from)
										.sort()
										.map((skill) => {
											const checked = selectedSkills.includes(skill);
											const disabled =
												!checked &&
												selectedSkills.length >=
													classStartingInfo.skillProficiencies.choose;
											return (
												<PickChip
													key={skill}
													selected={checked}
													disabled={disabled}
													onClick={() => toggleSkill(skill)}
													label={camelCaseToTitleCase(skill)}
												/>
											);
										})}
								</div>
								{className === "Rogue" && (
									<div className="mt-5 border-t border-base-300 pt-5">
										<div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
											<div>
												<h3 className="font-medium">Expertise</h3>
												<p className="text-sm opacity-70">
													Choose 2 of your selected skills, or 1 skill and thieves&apos;
													tools.
												</p>
											</div>
											<span className="text-xs tabular-nums opacity-60">
												{expertiseSelections.length} / 2 chosen
											</span>
										</div>
										{expertiseOptions.length === 0 ? (
											<p className="text-sm opacity-55">
												Pick your skills first to choose Expertise.
											</p>
										) : (
											<div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
												{expertiseOptions.map((option) => (
													<PickChip
														key={option}
														selected={expertiseSelections.includes(option)}
														disabled={
															!expertiseSelections.includes(option) &&
															expertiseSelections.length >= 2
														}
														onClick={() =>
															toggleLimitedSelection(
																setExpertiseSelections,
																option,
																2,
															)
														}
														label={
															option === "thieves' tools"
																? "Thieves' tools"
																: camelCaseToTitleCase(option)
														}
													/>
												))}
											</div>
										)}
									</div>
								)}
							</Section>

							<Section
								title="Starting equipment"
								hint="Automatic items included; pick one per group"
							>
								{automaticEquipmentNames.length > 0 && (
									<div className="flex flex-col gap-1.5">
										<span className="text-sm opacity-70">Automatic</span>
										<div className="flex flex-wrap gap-1.5">
											{automaticEquipmentNames.map((items, index) => (
												<span
													key={`${items}-${index}`}
													className="rounded-md bg-base-100/70 px-2 py-1 text-xs ring-1 ring-base-300/60"
												>
													{items}
												</span>
											))}
										</div>
									</div>
								)}
								<div className="mt-4 flex flex-col gap-4">
									{classStartingInfo.startingEquipment.choices.map(
										(choiceGroup, index) => {
											const options = Object.entries(choiceGroup.from);
											return (
												<div key={index} className="flex flex-col gap-2">
													<div className="flex items-baseline justify-between gap-3">
														<h3 className="text-sm font-medium">
															Choice {index + 1}
														</h3>
														{choiceGroup.choose === 1 ? (
															<span className="text-xs opacity-60">
																{classEquipmentSelections[index]
																	? "Chosen"
																	: "Pick one"}
															</span>
														) : (
															<span className="text-xs text-warning">
																Choose {choiceGroup.choose} — not supported yet
															</span>
														)}
													</div>
													{choiceGroup.choose === 1 ? (
														<div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
															{options.map(([optionName, option]) => (
																<PickChip
																	key={optionName}
																	selected={
																		classEquipmentSelections[index] ===
																		optionName
																	}
																	onClick={() =>
																		setClassEquipmentSelections((prev) => ({
																			...prev,
																			[index]: optionName,
																		}))
																	}
																	label={camelCaseToTitleCase(optionName)}
																	description={describeChoiceOption(optionName, option)}
																/>
															))}
														</div>
													) : (
														<p className="text-xs text-warning">
															Multi-pick equipment choices are not supported
															yet.
														</p>
													)}
												</div>
											);
										},
									)}
								</div>
							</Section>
						</>
					) : (
						<p className="rounded-xl border border-base-300 p-4 text-sm opacity-70">
							Starting setup data is not available for {className} yet.
						</p>
					)}

					{spellPickOptions && (
						<Section title="Starting spells" hint="Pick what your character knows at level 1">
							<div className="flex flex-col gap-6">
								<SpellPicker
									title="Cantrips"
									spells={spellPickOptions.cantrips}
									selected={selectedCantrips}
									max={spellPickOptions.cantripCount}
									onToggle={(name) =>
										toggleLimitedSelection(
											setSelectedCantrips,
											name,
											spellPickOptions.cantripCount,
										)
									}
								/>
								<SpellPicker
									title="1st-level spells"
									spells={spellPickOptions.leveled}
									selected={selectedSpells}
									max={spellPickOptions.leveledCount}
									onToggle={(name) =>
										toggleLimitedSelection(
											setSelectedSpells,
											name,
											spellPickOptions.leveledCount,
										)
									}
								/>
							</div>
						</Section>
					)}

					{safeLevel > 1 && (
						<Section title="Hit points after level 1">
							<div className="flex flex-col gap-3">
								<p className="text-sm opacity-70">
									Level 1 uses the maximum hit die plus CON modifier. Choose how later
									levels add HP.
								</p>
								<Field label="Additional HP mode">
									<select
										className="select select-bordered w-full"
										value={hpMode}
										onChange={(e) => setHpMode(e.target.value as HpMode)}
									>
										<option value="average">Average + CON per level</option>
										<option value="manual">Manual per level + CON</option>
									</select>
								</Field>
								{hpMode === "manual" && (
									<div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
										{Array.from({ length: extraHpLevels }, (_, index) => (
											<label key={index} className="flex flex-col gap-1">
												<span className="text-xs opacity-70">
													Level {index + 2}
												</span>
												<input
													type="number"
													min={1}
													className="input input-bordered input-sm w-full"
													value={manualHpByLevel[index] ?? 1}
													onChange={(e) => {
														const value = Number(e.target.value);
														setManualHpByLevel((prev) => {
															const next = [...prev];
															next[index] = value;
															return next;
														});
													}}
												/>
											</label>
										))}
									</div>
								)}
							</div>
						</Section>
					)}
				</div>

				<aside className="lg:sticky lg:top-6">
					<div className="rounded-xl border border-base-300 bg-base-200 p-5 shadow-sm">
						<CharacterPreview character={preview} />
						<div className="mt-5 flex flex-col gap-2 border-t border-base-300 pt-4">
							{error && (
								<p role="alert" className="text-sm font-medium text-error">
									{error}
								</p>
							)}
							<button type="submit" className="btn btn-primary w-full">
								Create character
							</button>
							<Link href="/" className="btn btn-ghost w-full">
								Cancel
							</Link>
						</div>
					</div>
				</aside>
			</form>
		</div>
	);
}
