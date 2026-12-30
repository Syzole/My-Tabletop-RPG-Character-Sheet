import { Character } from "@/types/character";
import { isWeapon, Weapon } from "@/types/item";
import { useMemo, useState } from "react";
import { Feature, featureType, isFeature } from "@/types/feature";
import { calculateAttackBonus } from "@/utils/character";
import { capitalizeFirstLetter, formatPropertyKey } from "@/utils/text";
import useCharacterStore from "@/stores/CharacterStore";
import useFocusStore from "@/stores/FocusStore";
import { CharacterSpellEntry, isSpellEntry } from "@/types/spellcasting";
import { castingTimeType } from "@/types/spell";
import {
    formatSpellEffect,
    formatSpellHitOrDC,
    formatSpellRange,
} from "@/utils/spellDisplay";
import { getAllFeatures } from "@/utils/feature";
import { getUnlockedFeaturesByLevel } from "@/utils/featureUnlocks";

const tabs = [ "All", "Attack", "Action", "Bonus Action", "Reaction", "Other" ];

type ActionRow = [ string, Feature | Weapon | CharacterSpellEntry ];

function entriesOf<T>(map: Map<string, T>): Array<[ string, T ]> {
    return Array.from(map.entries());
}


export default function ActionBox({ classname }: { classname?: string }) {
    const { character } = useCharacterStore();

    if (!character) {
        return <></>;
    }

    return <ActionBoxContent character={ character } classname={ classname } />;
}

function ActionBoxContent({ character, classname }: { character: Character; classname?: string }) {
    const [ activeTab, setActiveTab ] = useState<string>("All");

    // Memoize action arrays to avoid recalculating on every render
    //const attackArray = character.equipment?.filter((item) => (item.equipped && isWeapon(item))) || [];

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


    //console.log("Attack Array:", attackArray);

    return (
        <div
            className={ `action-box ${classname || ""}` }
        >
            <div className="tabs mb-5 tabs-box justify-between w-full ">
                { tabs.map((tab) => (
                    <a
                        key={ tab }
                        className={ `
                        tab px-6 py-3 transition-all duration-300 ease-in-out grow text-center
                        ${activeTab === tab ? "tab-active" : "opacity-60"}
                        `}
                        onClick={ () => setActiveTab(tab) }
                    >
                        { tab }
                    </a>
                )) }
            </div>
            <div className="h-full">
                <table className="table table-fixed w-full">
                    <thead>
                        <tr>
                            <th className="px-4 py-2 w-2/6">Attack</th>
                            <th className="px-4 py-2 w-1/6">Range</th>
                            <th className="px-4 py-2 w-1/6">Hit/DC</th>
                            <th className="px-4 py-2 w-1/6">Damage/Type</th>
                            <th className="px-4 py-2 w-1/6">Notes</th>
                        </tr>
                    </thead>
                    <tbody>
                        { filteredArray.map(([ name, item ], index) => (
                            <ActionTableRow key={ index } name={ name } target={ item } character={ character } />
                        )) }
                    </tbody>
                </table>
            </div>
        </div>
    );
}

function ActionTableRow({ name, target, character }: { name: string; target: Weapon | Feature | CharacterSpellEntry; character: Character }) {
    const { setFocusItem } = useFocusStore();

    if (!target) return null;

    // Use type narrowing
    if (isWeapon(target)) {
        // TypeScript now knows target is a Weapon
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
                    { target.properties
                        ? Array.from(target.properties)
                            .map((prop) => formatPropertyKey(prop))
                            .join(", ")
                        : "" }
                </td>
            </tr>
        );
    }

    // Otherwise it's a Feature
    if (isFeature(target)) {
        return (
            <tr onClick={ () => setFocusItem(target, name) } className="cursor-pointer">
                <td className="w-2/6">{ name }</td>
                <td className="w-1/6">{ target.range ? `${target.range}ft` : "—" }</td>
                <td className="w-1/6">--</td>
                <td className="w-1/6">
                    { target.damage
                        ? `${target.damage.diceCount}d${target.damage.diceValue}${target.damage.type ? ` ${capitalizeFirstLetter(target.damage.type)}` : ""
                        }`
                        : "--" }
                </td>
                <td className="w-1/6"></td>
            </tr>
        );
    }

    if (isSpellEntry(target)) {
        return (
            <tr>
                <td className="w-2/6">{ target.spell.name || name }</td>
                <td className="w-1/6">{ formatSpellRange(target.spell) }</td>
                <td className="w-1/6">{ formatSpellHitOrDC(character, name, target.spell) }</td>
                <td className="w-1/6">{ formatSpellEffect(target.spell) }</td>
                <td className="w-1/6">{ target.spell.components.verbal ? "V" : "" } { target.spell.components.somatic ? "S" : "" } { target.spell.components.material ? "M" : "" }</td>
            </tr>
        );
    }
}
