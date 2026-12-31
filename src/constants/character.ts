export const classes = {
	barbarian: "Barbarian",
	bard: "Bard",
	cleric: "Cleric",
	druid: "Druid",
	fighter: "Fighter",
	monk: "Monk",
	paladin: "Paladin",
	ranger: "Ranger",
	rogue: "Rogue",
	sorcerer: "Sorcerer",
	wizard: "Wizard",
	warlock: "Warlock",
};

export type classes = (typeof classes)[keyof typeof classes];