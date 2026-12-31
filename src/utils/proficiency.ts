export function calculateProficiencyBonus(level: number): number {
	const safeLevel = Number.isFinite(level) ? Math.min(20, Math.max(1, Math.round(level))) : 1;
	return 2 + Math.floor((safeLevel - 1) / 4);
}
