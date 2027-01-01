"use client";

import { Character } from "@/types/character";
import { isWeapon, Weapon } from "@/types/item";
import { useMemo, useState } from "react";
import { Feature, featureType, isFeature } from "@/types/feature";
import { calculateAttackBonus } from "@/utils/character";
import { capitalizeFirstLetter, formatPropertyKey } from "@/utils/text";
import useFocusStore from "@/stores/FocusStore";
import { CharacterSpellEntry, isSpellEntry } from "@/types/spellcasting";
import { castingTimeType } from "@/types/spell";
import { formatSpellEffect, formatSpellHitOrDC, formatSpellRange } from "@/utils/spell";
import { getAllFeatures } from "@/utils/feature";
import { getUnlockedFeaturesByLevel } from "@/utils/featureUnlocks";
import { useCharacterSession } from "@/components/CharacterSessionProvider";
import { resolveSpellDamageDice, rollAttack, rollFeatureDamage, rollWeaponDamage } from "@/utils/rolls";

const tabs = [ "All", "Attack", "Action", "Bonus Action", "Reaction", "Other" ];

type ActionRow = [ string, Feature | Weapon | CharacterSpellEntry ];

function entriesOf<T>(map: Map<string, T>): Array<[ string, T ]> {
    return Array.from(map.entries());
}


export default function ActionBox({ classname }: { classname?: string }) {
    const { record } = useCharacterSession();
    const { character } = record;

    if (!character) {
        return <></>;
    }

    return <ActionBoxContent character={ character } classname={ classname } />;
}

function ActionBoxContent({ character, classname }: { character: Character; classname?: string }) {
    const [ activeTab, setActiveTab ] = useState<string>("All");

    const unlockedFeatures = useMemo(
        () => getUnlockedFeaturesByLevel(getAllFeatures(character), character.level),
        [ character ],
    );

    const featureMaps = useMemo(() => {
        const maps: Record<string, Map<string, Feature>> = {
            [featureType.Action]: new Map(),
            [featureType.BonusAction]: new Map(),
            [featureType.Reaction]: new Map(),
            [featureType.Other]: new Map(),
        };
        Object.entries(unlockedFeatures).forEach(([ name, feature ]) => {
            maps[ feature.type ]?.set(name, feature);
        });
        return maps;
    }, [ unlockedFeatures ]);

    const weaponMap = useMemo(() => {
        const map = new Map<string, Weapon>();
        Object.entries(character.equipment ?? {}).forEach(([ name, item ]) => {
            if (item.equipped === true && isWeapon(item)) {
                map.set(name, item);
            }
        });
        return map;
    }, [ character.equipment ]);

    const spellMap = useMemo(() => {
        const map = new Map<string, CharacterSpellEntry>();
        Object.entries(character.spellcasting?.spells ?? {}).forEach(([ name, entry ]) => {
            map.set(name, entry);
        });
        return map;
    }, [ character.spellcasting?.spells ]);

    const spellGroups = useMemo(() => {
        const groups: Record<string, Map<string, CharacterSpellEntry>> = {
            [castingTimeType.Action]: new Map(),
            [castingTimeType.BonusAction]: new Map(),
            [castingTimeType.Reaction]: new Map(),
            other: new Map(),
        };
        spellMap.forEach((entry, name) => {
            const type = entry.spell.castingTime.type;
            const key =
                type === castingTimeType.Action ||
                type === castingTimeType.BonusAction ||
                type === castingTimeType.Reaction
                    ? type
                    : "other";
            groups[ key ].set(name, entry);
        });
        return groups;
    }, [ spellMap ]);

    const filteredArray = useMemo(() => {
        const filterMap: Record<string, ActionRow[]> = {
            "All": [
                ...entriesOf(weaponMap),
                ...entriesOf(featureMaps[ featureType.Action ]),
                ...entriesOf(featureMaps[ featureType.BonusAction ]),
                ...entriesOf(featureMaps[ featureType.Reaction ]),
                ...entriesOf(featureMaps[ featureType.Other ]),
                ...entriesOf(spellMap),
            ],
            "Attack": entriesOf(weaponMap),
            "Action": [
                ...entriesOf(featureMaps[ featureType.Action ]),
                ...entriesOf(weaponMap),
                ...entriesOf(spellGroups[ castingTimeType.Action ]),
            ],
            "Bonus Action": [
                ...entriesOf(featureMaps[ featureType.BonusAction ]),
                ...entriesOf(spellGroups[ castingTimeType.BonusAction ]),
            ],
            "Reaction": [
                ...entriesOf(featureMaps[ featureType.Reaction ]),
                ...entriesOf(spellGroups[ castingTimeType.Reaction ]),
            ],
            "Other": [
                ...entriesOf(featureMaps[ featureType.Other ]),
                ...entriesOf(spellGroups.other),
            ],
        };
        return filterMap[ activeTab ] || [];
    }, [ activeTab, weaponMap, featureMaps, spellMap, spellGroups ]);

    return (
        <div
            className={ `action-box ${classname || ""}` }
        >
            <div className="mb-3 flex flex-wrap gap-1" role="tablist" aria-label="Action filters">
                { tabs.map((tab) => (
                    <button
                        type="button"
                        key={ tab }
                        role="tab"
                        aria-selected={ activeTab === tab }
                        className={ `
                        cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors
                        ${activeTab === tab
                            ? "border-primary bg-primary/15 text-primary"
                            : "border-base-300 opacity-70 hover:opacity-100"}
                        `}
                        onClick={ () => setActiveTab(tab) }
                    >
                        { tab }
                    </button>
                )) }
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                    <thead className="text-[11px] uppercase tracking-wider opacity-60">
                        <tr className="border-b border-base-300">
                            <th className="px-3 py-2 font-semibold w-2/6">Attack</th>
                            <th className="px-3 py-2 font-semibold w-1/6">Range</th>
                            <th className="px-3 py-2 font-semibold w-1/6">Hit/DC</th>
                            <th className="px-3 py-2 font-semibold w-1/6">Damage/Type</th>
                            <th className="px-3 py-2 font-semibold w-1/6">Notes</th>
                        </tr>
                    </thead>
                    <tbody>
                        { filteredArray.length === 0 ? (
                            <tr>
                                <td colSpan={ 5 } className="px-3 py-6 text-center text-sm opacity-60">
                                    Nothing here yet.
                                </td>
                            </tr>
                        ) : filteredArray.map(([ name, item ], index) => (
                            <ActionTableRow key={ `${name}-${index}` } name={ name } target={ item } character={ character } />
                        )) }
                    </tbody>
                </table>
            </div>
        </div>
    );
}


function ActionTableRow({ name, target, character }: { name: string; target: Weapon | Feature | CharacterSpellEntry; character: Character }) {
    const { setFocusItem } = useFocusStore();
    const { addRoll, dispatchCommand } = useCharacterSession();

    if (!target) return null;

    if (isWeapon(target)) {
        const bonus = calculateAttackBonus(target, character);
        const hitText = capitalizeFirstLetter(bonus > 0 ? `+${bonus}` : bonus.toString());
        const range = target.range
            ? `${target.range.normal}ft${target.range.long ? `/${target.range.long}ft` : ""}`
            : "5ft";
        const damage = `${target.damage.diceCount}d${target.damage.diceValue}`;
        const damageType = capitalizeFirstLetter(target.damage.type || "—");

        return (
            <tr onClick={ () => setFocusItem(target, name) } className="cursor-pointer">
                <td className="w-2/6">{ name }</td>
                <td className="w-1/6">{ range }</td>
                <td className="w-1/6">{ hitText }</td>
                <td className="w-1/6">{ `${damage} ${capitalizeFirstLetter(damageType)}` }</td>
                <td className="w-1/6">
                    <div className="flex flex-wrap gap-1">
                        { target.properties
                            ? Array.from(target.properties)
                                .map((prop) => formatPropertyKey(prop))
                                .join(", ")
                            : "" }
                        <button
                            type="button"
                            className="btn btn-xs btn-outline"
                            onClick={ (event) => {
                                event.stopPropagation();
                                addRoll(rollAttack(character, target));
                            } }
                        >
                            Attack
                        </button>
                        <button
                            type="button"
                            className="btn btn-xs btn-outline"
                            onClick={ (event) => {
                                event.stopPropagation();
                                addRoll(rollWeaponDamage(character, target));
                            } }
                        >
                            Damage
                        </button>
                    </div>
                </td>
            </tr>
        );
    }

    if (isFeature(target)) {
        return (
            <tr onClick={ () => setFocusItem(target, name) } className="cursor-pointer">
                <td className="w-2/6">{ name }</td>
                <td className="w-1/6">{ target.range ? `${target.range}ft` : "—" }</td>
                <td className="w-1/6">--</td>
                <td className="w-1/6">
                    <div className="flex flex-wrap items-center gap-1">
                        { target.damage
                            ? `${target.damage.diceCount}d${target.damage.diceValue}${target.damage.type ? ` ${capitalizeFirstLetter(target.damage.type)}` : ""}`
                            : "--" }
                        { target.damage && (
                            <button
                                type="button"
                                className="btn btn-xs btn-outline"
                                onClick={ (event) => {
                                    event.stopPropagation();
                                    addRoll(rollFeatureDamage(target));
                                } }
                            >
                                Roll
                            </button>
                        ) }
                    </div>
                </td>
                <td className="w-1/6">
                    { target.name === "Sneak Attack" && (
                        <label className="flex items-center gap-1 text-xs" onClick={ (event) => event.stopPropagation() }>
                            <input
                                type="checkbox"
                                className="checkbox checkbox-xs"
                                checked={ target.usedThisTurn === true }
                                onChange={ (event) => {
                                    void dispatchCommand({
                                        type: "setFeatureUsedThisTurn",
                                        featureKey: name,
                                        usedThisTurn: event.target.checked,
                                    }).catch(() => {});
                                } }
                            />
                            Used
                        </label>
                    ) }
                </td>
            </tr>
        );
    }

    if (isSpellEntry(target)) {
        return (
            <tr>
                <td className="w-2/6">{ target.spell.name || name }</td>
                <td className="w-1/6">{ formatSpellRange(target.spell) }</td>
                <td className="w-1/6">{ formatSpellHitOrDC(character, name, target.spell) }</td>
                <td className="w-1/6">
                    { formatSpellEffect(
                        target.spell,
                        target.spell.damage
                            ? resolveSpellDamageDice(character, name, target.spell.level)
                            : undefined,
                    ) }
                </td>
                <td className="w-1/6">{ target.spell.components.verbal ? "V" : "" } { target.spell.components.somatic ? "S" : "" } { target.spell.components.material ? "M" : "" }</td>
            </tr>
        );
    }
}
