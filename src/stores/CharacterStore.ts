// stores/characterStore.ts
import { create } from "zustand";
import { Character } from "@/types/character";
import {
  copyUnlockedClassFeatures,
  newlyUnlockedRaceFeatures,
} from "@/constants/featureSources";

type CharacterStore = {
  character: Character | null;
  setCharacter: (character: Character) => void;
  updateCharacterField: <K extends keyof Character>(key: K, value: Character[K]) => void;
  /** Level up and clone newly unlocked class/subclass catalog features onto the character. */
  levelUpCharacter: () => string[];
};

const useCharacterStore = create<CharacterStore>((set, get) => ({
  character: null,
  setCharacter: (character) => set({ character }),
  updateCharacterField: (key, value) =>
    set((state) => ({
      character: state.character ? { ...state.character, [key]: value } : null,
    })),
  levelUpCharacter: () => {
    const c = get().character;
    if (!c) return [];
    const primaryLevel = c.classes[0]?.level ?? c.level;
    const nextClassLevel = primaryLevel + 1;
    const classes = c.classes.map((entry, index) =>
      index === 0 ? { ...entry, level: nextClassLevel } : entry,
    );
    const nextLevel = classes.length
      ? classes.reduce((total, entry) => total + entry.level, 0)
      : c.level + 1;
    const { features, newlyUnlocked: classUnlocked } = copyUnlockedClassFeatures(
      { classes },
      c.features ?? {},
    );
    const raceUnlocked = newlyUnlockedRaceFeatures(c, c.level, nextLevel);
    set({ character: { ...c, level: nextLevel, classes, features } });
    return [...classUnlocked, ...raceUnlocked];
  },
}));

export default useCharacterStore;
