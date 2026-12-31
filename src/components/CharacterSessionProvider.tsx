"use client";

import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
	type ReactNode,
} from "react";
import type { CharacterCommand } from "@/types/commands";
import type { CharacterRecord } from "@/types/characterRecord";
import type { CharacterRepository } from "@/storage/characterRepository";
import type { RollResult } from "@/utils/dice";
import useCharacterStore from "@/stores/CharacterStore";

export interface RollLogEntry {
	id: string;
	result: RollResult;
}

type CharacterSessionValue = {
	record: CharacterRecord;
	isBusy: boolean;
	error: string | null;
	clearError: () => void;
	dispatchCommand: (command: CharacterCommand) => Promise<void>;
	rollLog: RollLogEntry[];
	addRoll: (result: RollResult) => void;
	clearRolls: () => void;
};

const CharacterSessionContext = createContext<CharacterSessionValue | null>(null);

export function useCharacterSession(): CharacterSessionValue {
	const value = useContext(CharacterSessionContext);
	if (!value) {
		throw new Error("useCharacterSession must be used inside CharacterSessionProvider");
	}
	return value;
}

export default function CharacterSessionProvider({
	record: initialRecord,
	repository,
	actorId,
	children,
}: {
	record: CharacterRecord;
	repository: CharacterRepository;
	actorId: string;
	children: ReactNode;
}) {
	const [ record, setRecord ] = useState(initialRecord);
	const recordRef = useRef(initialRecord);
	const queueRef = useRef<Promise<void>>(Promise.resolve());
	const [ isBusy, setIsBusy ] = useState(false);
	const [ error, setError ] = useState<string | null>(null);
	const [ rollLog, setRollLog ] = useState<RollLogEntry[]>([]);
	const rollCounter = useRef(0);

	useEffect(() => {
		useCharacterStore.getState().setCharacter(initialRecord.character);
	}, [ initialRecord ]);

	const clearError = useCallback(() => setError(null), []);

	const dispatchCommand = useCallback(
		(command: CharacterCommand): Promise<void> => {
			const task = queueRef.current.then(async () => {
				setIsBusy(true);
				try {
					const next = await repository.applyCommand(
						actorId,
						recordRef.current.id,
						command,
					);
					recordRef.current = next;
					setRecord(next);
					useCharacterStore.getState().setCharacter(next.character);
					setError(null);
				} catch (err) {
					setError(err instanceof Error ? err.message : "Command failed");
					throw err;
				} finally {
					setIsBusy(false);
				}
			});
			// Keep the queue alive after a failed command; callers still see the rejection.
			queueRef.current = task.catch(() => {});
			return task;
		},
		[ actorId, repository ],
	);

	const addRoll = useCallback((result: RollResult) => {
		rollCounter.current += 1;
		setRollLog((prev) => [
			...prev,
			{ id: `${Date.now()}-${rollCounter.current}`, result },
		]);
	}, []);

	const clearRolls = useCallback(() => setRollLog([]), []);

	const value = useMemo<CharacterSessionValue>(
		() => ({
			record,
			isBusy,
			error,
			clearError,
			dispatchCommand,
			rollLog,
			addRoll,
			clearRolls,
		}),
		[ record, isBusy, error, clearError, dispatchCommand, rollLog, addRoll, clearRolls ],
	);

	return (
		<CharacterSessionContext.Provider value={ value }>
			{ children }
		</CharacterSessionContext.Provider>
	);
}
