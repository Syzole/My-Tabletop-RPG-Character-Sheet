"use client";

import { useCharacterSession } from "@/components/CharacterSessionProvider";
import { Character } from "@/types/character";
import { castingTimeType, Spell, SpellLevel } from "@/types/spell";
import { CharacterSpellcasting, CharacterSpellEntry } from "@/types/spellcasting";
import { resolveSpellDamageDice, rollSpellAttack, rollSpellDamage } from "@/utils/rolls";
import {
    canConsumeFreeCast,
    canConsumePactSlot,
    canConsumeSlot,
    CastMethod,
    formatSpellEffect,
    formatSpellHitOrDC,
    formatSpellRange,
} from "@/utils/spell";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

function ordinalSpellLevel(level: number): string {
    const ordinals = ["", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th"];
    return ordinals[level] ?? `${level}th`;
}

function formatCastingTime(spell: Spell): string {
    const { type, amount } = spell.castingTime;
    if (type === castingTimeType.Minute && amount != null) {
        return `${amount} min`;
    }
    if (type === castingTimeType.Hour && amount != null) {
        return `${amount} hr`;
    }
    return type;
}

type SpellRow = { spellKey: string; entry: CharacterSpellEntry };

// Reusable slot-dot row for either standard spell slots or pact slots.
// Filled dots represent expended slots; clicking one restores exactly 1.
function SpellSlotBoxes({
    slotLevel,
    maxSlots,
    usedSlots,
    filledClassName,
    onRestore,
    labelPrefix,
}: {
    slotLevel: number;
    maxSlots: number;
    usedSlots: number;
    filledClassName: string;
    onRestore: () => void;
    labelPrefix: string;
}) {
    const indices = Array.from({ length: maxSlots }, (_, i) => i);

    return (
        <div
            className="flex flex-wrap items-center"
            role="group"
            aria-label={`${labelPrefix} (${ordinalSpellLevel(slotLevel)}): ${usedSlots} of ${maxSlots} expended`}
        >
            {indices.map(i => {
                const filled = i < usedSlots;
                return (
                    <button
                        key={i}
                        type="button"
                        disabled={!filled}
                        title={filled ? `Restore 1 ${labelPrefix.toLowerCase()}` : "Available slot"}
                        aria-label={
                            filled
                                ? `Expended slot ${i + 1} of ${maxSlots}, click to restore`
                                : `Available slot ${i + 1} of ${maxSlots}`
                        }
                        onClick={() => {
                            if (filled) {
                                onRestore();
                            }
                        }}
                        className={[
                            "h-5 w-5 shrink-0 rounded-sm border transition-colors mr-1.5",
                            filled
                                ? `cursor-pointer ${filledClassName}`
                                : "cursor-default border-base-300 bg-base-100 opacity-80",
                        ].join(" ")}
                    />
                );
            })}
        </div>
    );
}

export default function SpellBox({ classname }: { classname?: string }) {
    const { record, dispatchCommand } = useCharacterSession();
    const character = record.character;
    if (!character) {
        return <></>;
    }

    const spellcasting = character.spellcasting;
    const spellsMap = spellcasting?.spells;
    const spellEntries = Object.entries(spellsMap ?? {}) as [string, CharacterSpellEntry][];

    const cantripRows: SpellRow[] = spellEntries
        .filter(([, e]) => e.spell.level === 0)
        .map(([spellKey, entry]) => ({ spellKey, entry }))
        .sort((a, b) => a.entry.spell.name.localeCompare(b.entry.spell.name));

    const leveledSlots = spellcasting?.leveledSlots ?? {};
    const pactSlots = spellcasting?.pactSlots;
    const hasPactSlots = (pactSlots?.max ?? 0) > 0;
    const slotLevelsWithSlots = Object.keys(leveledSlots)
        .map(Number)
        .filter(lv => (leveledSlots[lv]?.max ?? 0) > 0)
        .sort((a, b) => a - b);
    // Render one section per slot level, merging standard + pact display
    // when pact slots happen to be at the same level.
    const displaySlotLevels = Array.from(
        new Set([...slotLevelsWithSlots, ...(hasPactSlots && pactSlots ? [pactSlots.slotLevel] : [])]),
    ).sort((a, b) => a - b);

    function rowsForSlotTier(slotLevel: number): SpellRow[] {
        return spellEntries
            .filter(([, e]) => e.spell.level >= 1 && e.spell.level <= slotLevel)
            .map(([spellKey, entry]) => ({ spellKey, entry }))
            .sort((a, b) => {
                if (a.entry.spell.level !== b.entry.spell.level) {
                    return a.entry.spell.level - b.entry.spell.level;
                }
                return a.entry.spell.name.localeCompare(b.entry.spell.name);
            });
    }

    const leveledKnown = spellEntries.filter(([, e]) => e.spell.level > 0);
    const spellsByBaseLevel = leveledKnown.reduce((acc: Record<number, SpellRow[]>, [spellKey, entry]) => {
        const lv = entry.spell.level;
        acc[lv] = [...(acc[lv] ?? []), { spellKey, entry }];
        return acc;
    }, {});
    const baseLevelsSorted = Object.keys(spellsByBaseLevel)
        .map(Number)
        .sort((a, b) => a - b);

    const hasAnyContent = cantripRows.length > 0 || leveledKnown.length > 0;

    const useSlotTiers = displaySlotLevels.length > 0;

    if (!hasAnyContent) {
        return (
            <div className={`spell-box ${classname ?? ""}`}>
                <p className="rounded-lg border border-base-300 bg-base-200/30 px-4 py-8 text-center text-sm opacity-70">
                    No spells on this character.
                </p>
            </div>
        );
    }

    if (!spellcasting) {
        return (
            <div className={`spell-box ${classname ?? ""}`}>
                <p className="rounded-lg border border-base-300 bg-base-200/30 px-4 py-8 text-center text-sm opacity-70">
                    No spellcasting data.
                </p>
            </div>
        );
    }

    return (
        <div className={`spell-box flex flex-col gap-5 w-full min-w-0 ${classname ?? ""}`}>
            {cantripRows.length > 0 && (
                <section key="cantrips" className="rounded-xl border border-base-300 bg-base-100 shadow-sm min-w-0">
                    <div className="border-b border-base-300 bg-base-200/40 px-4 py-2.5">
                        <h2 className="text-sm font-semibold tracking-wide text-base-content/90">Cantrips</h2>
                        <p className="mt-0.5 text-xs text-base-content/50">
                            {cantripRows.length} spell{cantripRows.length === 1 ? "" : "s"}
                        </p>
                    </div>
                    <div className="overflow-x-auto overflow-y-visible">
                        <SpellTable rows={cantripRows} character={character} slotContext={null} castSlotLevel={null} />
                    </div>
                </section>
            )}

            {useSlotTiers
                ? displaySlotLevels.map(slotLevel => {
                      const tierRows = rowsForSlotTier(slotLevel);
                      const title = `${ordinalSpellLevel(slotLevel)}-level slots`;
                      const leveledPool = leveledSlots[slotLevel];
                      const pactPoolAtLevel = pactSlots && pactSlots.slotLevel === slotLevel ? pactSlots : null;

                      return (
                          <section
                              key={`slot-${slotLevel}`}
                              className="rounded-xl border border-base-300 bg-base-100 shadow-sm min-w-0"
                          >
                              <div className="border-b border-base-300 bg-base-200/40 px-4 py-2.5">
                                  <h2 className="text-sm font-semibold tracking-wide text-base-content/90">{title}</h2>
                                  {(leveledPool || pactPoolAtLevel) && (
                                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5">
                                          {leveledPool && (
                                              <div className="flex items-center gap-2">
                                                  <span className="text-xs font-medium text-base-content/70">
                                                      Spell Slots
                                                  </span>
                                                  <SpellSlotBoxes
                                                      slotLevel={slotLevel}
                                                      maxSlots={leveledPool.max}
                                                      usedSlots={leveledPool.used}
                                                      filledClassName="border-primary bg-primary hover:bg-primary/90"
                                                      labelPrefix="Spell slots"
                                                      onRestore={() => {
                                                          void dispatchCommand({
                                                              type: "restoreSpellSlot",
                                                              slotLevel,
                                                          }).catch(() => {});
                                                      }}
                                                  />
                                              </div>
                                          )}
                                          {pactPoolAtLevel && (
                                              <div className="flex items-center gap-2">
                                                  <span className="text-xs font-medium text-base-content/70">
                                                      Pact Slots
                                                  </span>
                                                  <SpellSlotBoxes
                                                      slotLevel={slotLevel}
                                                      maxSlots={pactPoolAtLevel.max}
                                                      usedSlots={pactPoolAtLevel.used}
                                                      filledClassName="border-accent bg-accent hover:bg-accent/90"
                                                      labelPrefix="Pact slots"
                                                      onRestore={() => {
                                                          void dispatchCommand({ type: "restorePactSpellSlot" }).catch(
                                                              () => {},
                                                          );
                                                      }}
                                                  />
                                              </div>
                                          )}
                                      </div>
                                  )}
                              </div>
                              <div className="overflow-x-auto overflow-y-visible">
                                  {tierRows.length === 0 ? (
                                      <p className="px-4 py-6 text-center text-sm opacity-60">
                                          No spells of {ordinalSpellLevel(slotLevel)} level or lower known.
                                      </p>
                                  ) : (
                                      <SpellTable
                                          rows={tierRows}
                                          character={character}
                                          slotContext={slotLevel}
                                          castSlotLevel={slotLevel}
                                      />
                                  )}
                              </div>
                          </section>
                      );
                  })
                : baseLevelsSorted.map(baseLevel => {
                      const rows = [...(spellsByBaseLevel[baseLevel] ?? [])].sort((a, b) =>
                          a.entry.spell.name.localeCompare(b.entry.spell.name),
                      );
                      const title = `${ordinalSpellLevel(baseLevel)} spells`;

                      return (
                          <section
                              key={`base-${baseLevel}`}
                              className="rounded-xl border border-base-300 bg-base-100 shadow-sm min-w-0"
                          >
                              <div className="border-b border-base-300 bg-base-200/40 px-4 py-2.5">
                                  <h2 className="text-sm font-semibold tracking-wide text-base-content/90">{title}</h2>
                                  <p className="mt-0.5 text-xs text-base-content/50">
                                      {rows.length} spell{rows.length === 1 ? "" : "s"} · add spell-slot tracking to
                                      group by slot tier
                                  </p>
                              </div>
                              <div className="overflow-x-auto overflow-y-visible">
                                  <SpellTable
                                      rows={rows}
                                      character={character}
                                      slotContext={null}
                                      castSlotLevel={baseLevel}
                                  />
                              </div>
                          </section>
                      );
                  })}
        </div>
    );
}

function CastButton({
    spellcasting,
    spellKey,
    entry,
    levelToConsume,
}: {
    spellcasting: CharacterSpellcasting;
    spellKey: string;
    entry: CharacterSpellEntry;
    levelToConsume: number;
}) {
    const { dispatchCommand } = useCharacterSession();
    const [showPicker, setShowPicker] = useState(false);
    const pickerRef = useRef<HTMLDivElement | null>(null);
    const buttonRef = useRef<HTMLButtonElement | null>(null);
    const [pickerPos, setPickerPos] = useState<{ top: number; left: number } | null>(null);
    const isCantrip = entry.spell.level === SpellLevel.Cantrip;
    const canUseFree = !isCantrip && canConsumeFreeCast(entry);
    const canUseLeveled = canConsumeSlot(spellcasting, levelToConsume, entry);
    const canUsePact = canConsumePactSlot(spellcasting, entry, levelToConsume);
    const availableMethods: CastMethod[] = isCantrip
        ? []
        : [
              ...(canUseFree ? ["free" as const] : []),
              ...(canUseLeveled ? ["slots" as const] : []),
              ...(canUsePact ? ["pact" as const] : []),
          ];
    // Only show choice UI when more than one pool is valid for this cast tier.
    const needsChoice = availableMethods.length > 1;
    const enabled = isCantrip || availableMethods.length > 0;

    function positionPicker() {
        if (!buttonRef.current) return;
        const rect = buttonRef.current.getBoundingClientRect();
        // Keep the popover fixed to viewport coordinates so table/card layout
        // never expands when the chooser is opened.
        setPickerPos({
            top: rect.bottom + 4,
            left: Math.max(8, rect.right - 176),
        });
    }

    useEffect(() => {
        if (!showPicker) return;
        positionPicker();
        function handleOutsideClick(event: MouseEvent) {
            const target = event.target as Node;
            if (!pickerRef.current?.contains(target) && !buttonRef.current?.contains(target)) {
                setShowPicker(false);
            }
        }
        function handleEscape(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setShowPicker(false);
            }
        }
        function handleReposition() {
            // Re-anchor on scroll/resize so it stays aligned to the Cast button.
            positionPicker();
        }
        window.addEventListener("mousedown", handleOutsideClick);
        window.addEventListener("keydown", handleEscape);
        window.addEventListener("resize", handleReposition);
        window.addEventListener("scroll", handleReposition, true);
        return () => {
            window.removeEventListener("mousedown", handleOutsideClick);
            window.removeEventListener("keydown", handleEscape);
            window.removeEventListener("resize", handleReposition);
            window.removeEventListener("scroll", handleReposition, true);
        };
    }, [showPicker]);

    function castWith(method: CastMethod) {
        const selectedLevel =
            method === "free"
                ? entry.spell.level
                : method === "pact"
                  ? (spellcasting.pactSlots?.slotLevel ?? levelToConsume)
                  : levelToConsume;
        void dispatchCommand({
            type: "castSpell",
            method,
            spellName: spellKey,
            castLevel: selectedLevel,
        }).catch(() => {});
        setShowPicker(false);
        setPickerPos(null);
    }

    return (
        <div className="relative inline-flex justify-end" ref={pickerRef}>
            <button
                ref={buttonRef}
                type="button"
                className="btn btn-sm btn-primary"
                disabled={!enabled}
                title={
                    entry.freeCasts
                        ? entry.freeCasts.atWill
                            ? "At will"
                            : `Free casts remaining: ${entry.freeCasts.max - entry.freeCasts.used}/${entry.freeCasts.max}`
                        : undefined
                }
                onClick={() => {
                    if (!needsChoice) {
                        const method = isCantrip ? "slots" : availableMethods[0];
                        if (method) castWith(method);
                        return;
                    }
                    if (showPicker) {
                        setShowPicker(false);
                        setPickerPos(null);
                        return;
                    }
                    positionPicker();
                    setShowPicker(true);
                }}
            >
                Cast
            </button>
            {showPicker &&
                needsChoice &&
                pickerPos &&
                createPortal(
                    // Portal to document.body prevents clipping by table/card overflow.
                    <div
                        ref={pickerRef}
                        className="fixed z-9999 min-w-44 rounded-md border border-base-300 bg-base-100 p-1 shadow-lg"
                        style={{ top: pickerPos.top, left: pickerPos.left }}
                    >
                        {availableMethods.map(method => (
                            <button
                                key={method}
                                type="button"
                                className="btn btn-ghost btn-xs w-full justify-start"
                                onClick={() => castWith(method)}
                            >
                                {method === "free"
                                    ? entry.freeCasts?.atWill
                                        ? "Cast at will"
                                        : `Free cast (${entry.freeCasts ? entry.freeCasts.max - entry.freeCasts.used : 0} left)`
                                    : method === "pact"
                                      ? `Use pact slot (${ordinalSpellLevel(spellcasting.pactSlots?.slotLevel ?? levelToConsume)})`
                                      : `Use spell slot (${ordinalSpellLevel(levelToConsume)})`}
                            </button>
                        ))}
                    </div>,
                    document.body,
                )}
        </div>
    );
}

function SpellTable({
    rows,
    character,
    slotContext,
    castSlotLevel,
}: {
    rows: SpellRow[];
    character: Character;
    slotContext: number | null;
    /** Slot level to expend; null cantrips use cast with 0 (no slot). Base fallback: spell level. */
    castSlotLevel: number | null;
}) {
    const { addRoll } = useCharacterSession();
    const spellcasting = character.spellcasting;
    if (!spellcasting) return null;

    return (
        <table className="table table-fixed w-full">
            <colgroup>
                <col className="w-[22%]" />
                <col className="w-[15%]" />
                <col className="w-[13%]" />
                <col className="w-[15%]" />
                <col className="w-[20%]" />
                <col className="w-[15%]" />
            </colgroup>
            <thead>
                <tr className="border-base-200 [&>th]:font-medium [&>th]:text-xs [&>th]:uppercase [&>th]:tracking-wide [&>th]:text-base-content/60">
                    <th className="px-3 py-3">Name</th>
                    <th className="px-3 py-3">Time</th>
                    <th className="px-3 py-3">Range</th>
                    <th className="px-3 py-3">Hit / DC</th>
                    <th className="px-3 py-3">Effect</th>
                    <th className="px-3 py-3 text-right">Cast</th>
                </tr>
            </thead>
            <tbody>
                {rows.map(({ spellKey, entry }, index) => {
                    const spell = entry.spell;
                    const base = spell.level;

                    const levelToConsume = base === 0 ? 0 : (castSlotLevel ?? base);

                    return (
                        <tr
                            key={`${slotContext ?? "c"}-${spellKey}-${index}`}
                            className="border-base-200 hover:bg-base-200/30"
                        >
                            <td className="px-3 py-3 align-top">
                                <div className="font-medium">{spell.name}</div>
                                {entry.freeCasts && (
                                    <div className="text-xs text-base-content/60">
                                        {entry.freeCasts.atWill
                                            ? "At will"
                                            : `Free casts: ${entry.freeCasts.max - entry.freeCasts.used}/${entry.freeCasts.max}`}
                                    </div>
                                )}
                            </td>
                            <td className="px-3 py-3 align-top text-sm text-base-content/90">
                                {formatCastingTime(spell)}
                            </td>
                            <td className="px-3 py-3 align-top text-sm text-base-content/90">
                                {formatSpellRange(spell)}
                            </td>
                            <td className="px-3 py-3 align-top text-sm text-base-content/90">
                                {formatSpellHitOrDC(character, spellKey, spell)}
                            </td>
                            <td className="px-3 py-3 align-top text-sm text-base-content/90 tabular-nums">
                                {formatSpellEffect(
                                    spell,
                                    spell.damage
                                        ? resolveSpellDamageDice(character, spellKey, levelToConsume)
                                        : undefined,
                                )}
                            </td>
                            <td className="px-3 py-3 text-right align-top">
                                <div className="flex flex-wrap items-center justify-end gap-1.5">
                                    <CastButton
                                        spellcasting={spellcasting}
                                        spellKey={spellKey}
                                        entry={entry}
                                        levelToConsume={levelToConsume}
                                    />
                                    {spell.isAttackRoll && (
                                        <button
                                            type="button"
                                            className="btn btn-xs btn-outline"
                                            onClick={() => addRoll(rollSpellAttack(character, spellKey))}
                                        >
                                            Roll Attack
                                        </button>
                                    )}
                                    {spell.damage && (
                                        <button
                                            type="button"
                                            className="btn btn-xs btn-outline"
                                            onClick={() =>
                                                addRoll(rollSpellDamage(character, spellKey, levelToConsume))
                                            }
                                        >
                                            Roll Damage
                                        </button>
                                    )}
                                </div>
                            </td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
    );
}
