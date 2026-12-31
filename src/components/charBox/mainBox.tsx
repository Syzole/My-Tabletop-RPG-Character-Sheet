"use client";

import { useState } from "react";

import ActionBox from "./actionBox";
import InventoryBox from "./inventoryBox";
import CharacterFeatureBox from "./characterFeatureBox";
import useCharacterStore from "@/stores/CharacterStore";
import SpellBox from "./spellBox";
import { useCharacterSession } from "@/components/CharacterSessionProvider";
import FeatManager from "@/components/character/FeatManager";
import { camelCaseToTitleCase } from "@/utils/text";

const tabs = [
    "Actions",
    "Spells",
    "Inventory",
    "Character",
    "Background",
    "Notes",
    "Extras",
];

function NotesEditor() {
    const { record, dispatchCommand } = useCharacterSession();
    const notes = record.character.notes ?? "";

    return (
        <textarea
            key={ notes }
            aria-label="Notes"
            className="textarea textarea-bordered h-full min-h-72 w-full"
            defaultValue={ notes }
            onBlur={ (event) => {
                if (event.target.value !== notes) {
                    void dispatchCommand({ type: "setNotes", notes: event.target.value }).catch(() => {});
                }
            } }
        />
    );
}

function BackgroundPanel() {
    const { record } = useCharacterSession();
    const background = record.character.background;
    if (!background) return <p className="text-sm opacity-70">No background.</p>;

    const features = Object.values(background.features ?? {});

    return (
        <div className="flex flex-col gap-3 text-sm">
            <div>
                <h2 className="text-lg font-semibold">{ background.name }</h2>
                <p className="text-xs opacity-70">Source: { background.source }</p>
            </div>
            <div>
                <h3 className="font-semibold">Proficiencies</h3>
                <p>Skills: { background.proficiencies.skills.length ? background.proficiencies.skills.map(camelCaseToTitleCase).join(", ") : "None" }</p>
                <p>Tools: { background.proficiencies.tools.size ? Array.from(background.proficiencies.tools).join(", ") : "None" }</p>
                <p>
                    Languages: { background.proficiencies.languages.size
                        ? Array.from(background.proficiencies.languages.entries())
                            .map(([ language, count ]) => count > 1 ? `${language} (${count})` : language)
                            .join(", ")
                        : "None" }
                </p>
                <p>Gold: { background.gold }</p>
            </div>
            { background.feat && (
                <div>
                    <h3 className="font-semibold">Feat: { background.feat.name }</h3>
                    <p className="whitespace-pre-line opacity-80">{ background.feat.description }</p>
                </div>
            ) }
            { features.length > 0 && (
                <div className="flex flex-col gap-2">
                    <h3 className="font-semibold">Features</h3>
                    { features.map((feature) => (
                        <div key={ feature.name }>
                            <h4 className="font-medium">{ feature.name }</h4>
                            <p className="whitespace-pre-line opacity-80">{ feature.description }</p>
                        </div>
                    )) }
                </div>
            ) }
        </div>
    );
}

function ExtrasPanel() {
    const { dispatchCommand } = useCharacterSession();
    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-2">
                <button
                    type="button"
                    className="btn btn-sm btn-outline"
                    onClick={ () => {
                        void dispatchCommand({ type: "shortRest" }).catch(() => {});
                    } }
                >
                    Short Rest
                </button>
                <button
                    type="button"
                    className="btn btn-sm btn-outline"
                    onClick={ () => {
                        void dispatchCommand({ type: "longRest" }).catch(() => {});
                    } }
                >
                    Long Rest
                </button>
            </div>
            <FeatManager />
        </div>
    );
}

export default function MainBox() {

    const [ activeTab, setActiveTab ] = useState<string>("Inventory");
    const { character } = useCharacterStore();

    if (!character) {
        return <div>Loading character...</div>;
    }

    return (
        <div
            className="d-and-d-box gray flex flex-col w-full h-[600px] "
        >
            <div role="tablist" className="tabs mb-5 tabs-box justify-between " >
                { tabs.map((tab) => (
                    <button
                        type="button"
                        key={ tab }
                        className={ `
                        tab px-6 py-3 transition-all duration-300 ease-in-out grow
                        ${activeTab === tab ? "tab-active scale-105" : "opacity-70"}
                        `}
                        onClick={ () => setActiveTab(tab) }
                    >
                        { tab }
                    </button>
                )) }
            </div>
            <div
                className="bg-base-100 p-5 rounded-lg shadow-lg h-full overflow-auto no-scrollbar"
            >
                { activeTab === "Actions" && <ActionBox /> }
                { activeTab === "Spells" && <SpellBox /> }
                { activeTab === "Inventory" && <InventoryBox /> }
                { activeTab === "Character" && <CharacterFeatureBox /> }
                { activeTab === "Background" && <BackgroundPanel /> }
                { activeTab === "Notes" && <NotesEditor /> }
                { activeTab === "Extras" && <ExtrasPanel /> }
            </div>
        </div>
    );
}
