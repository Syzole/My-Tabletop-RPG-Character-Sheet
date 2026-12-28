/**
 * Generated from src/private-assets/sources/feats.json.
 * 17 XPHB feats marked srd52 or basicRules2024.
 * Do not edit by hand; regenerate from source data:
 *   node src/private-assets/scripts/genFeats.mjs
 */
import type { Feature } from "@/types/feature";
import type { FeatCategory } from "@/types/feat";

export const XPHB_FEATS: Record<string, Feature> = {
	"Ability Score Improvement": {
		"name": "Ability Score Improvement",
		"type": "Passive",
		"description": "Increase one ability score of your choice by 2, or increase two ability scores of your choice by 1. This feat can't increase an ability score above 20.\n\nRepeatable.\n\nYou can take this feat more than once.",
		"source": "Feat",
		"metadata": {
			"category": "General",
			"prerequisite": [
				{
					"level": 4
				}
			],
			"repeatable": true,
			"ability": [
				{
					"from": [
						"strength",
						"dexterity",
						"constitution",
						"intelligence",
						"wisdom",
						"charisma"
					],
					"amount": 2,
					"count": 1,
					"max": 20
				},
				{
					"from": [
						"strength",
						"dexterity",
						"constitution",
						"intelligence",
						"wisdom",
						"charisma"
					],
					"amount": 1,
					"count": 2,
					"max": 20
				}
			]
		}
	},
	"Alert": {
		"name": "Alert",
		"type": "Passive",
		"description": "You gain the following benefits.\n\nInitiative Proficiency.\n\nWhen you roll Initiative, you can add your Proficiency to the roll.\n\nInitiative Swap.\n\nImmediately after you roll Initiative, you can swap your Initiative with the Initiative of one willing ally in the same combat. You can't make this swap if you or the ally has the Incapacitated condition.",
		"source": "Feat",
		"metadata": {
			"category": "Origin"
		},
		"modifiers": [
			{
				"target": "initiative",
				"valueFrom": "proficiencyBonus"
			}
		]
	},
	"Archery": {
		"name": "Archery",
		"type": "Passive",
		"description": "You gain a +2 bonus to attack rolls you make with Ranged weapons.",
		"source": "Feat",
		"metadata": {
			"category": "Fighting Style",
			"prerequisite": [
				{
					"feature": [
						"Fighting Style"
					]
				}
			]
		},
		"modifiers": [
			{
				"target": "attackRoll",
				"value": 2,
				"condition": {
					"attackType": "ranged"
				}
			}
		]
	},
	"Boon of Combat Prowess": {
		"name": "Boon of Combat Prowess",
		"type": "Passive",
		"description": "You gain the following benefits.\n\nPeerless Aim.\n\nWhen you miss with an attack roll, you can hit instead. Once you use this benefit, you can't use it again until the start of your next turn.",
		"source": "Feat",
		"metadata": {
			"category": "Epic Boon",
			"prerequisite": [
				{
					"level": 19
				}
			],
			"ability": [
				{
					"from": [
						"strength",
						"dexterity",
						"constitution",
						"intelligence",
						"wisdom",
						"charisma"
					],
					"amount": 1,
					"count": 1,
					"max": 30
				}
			]
		}
	},
	"Boon of Dimensional Travel": {
		"name": "Boon of Dimensional Travel",
		"type": "Passive",
		"description": "You gain the following benefits.\n\nBlink Steps.\n\nImmediately after you take the Attack action or the Magic action, you can teleport up to 30 feet to an unoccupied space you can see.",
		"source": "Feat",
		"metadata": {
			"category": "Epic Boon",
			"prerequisite": [
				{
					"level": 19
				}
			],
			"ability": [
				{
					"from": [
						"strength",
						"dexterity",
						"constitution",
						"intelligence",
						"wisdom",
						"charisma"
					],
					"amount": 1,
					"count": 1,
					"max": 30
				}
			]
		}
	},
	"Boon of Fate": {
		"name": "Boon of Fate",
		"type": "Passive",
		"description": "You gain the following benefits.\n\nImprove Fate.\n\nWhen you or another creature within 60 feet of you succeeds on or fails a D20 Test, you can roll 2d4 and apply the total rolled as a bonus or penalty to the d20 roll. Once you use this benefit, you can't use it again until you roll Initiative or finish a Short Rest or Long Rest.",
		"source": "Feat",
		"metadata": {
			"category": "Epic Boon",
			"prerequisite": [
				{
					"level": 19
				}
			],
			"ability": [
				{
					"from": [
						"strength",
						"dexterity",
						"constitution",
						"intelligence",
						"wisdom",
						"charisma"
					],
					"amount": 1,
					"count": 1,
					"max": 30
				}
			]
		}
	},
	"Boon of Irresistible Offense": {
		"name": "Boon of Irresistible Offense",
		"type": "Passive",
		"description": "You gain the following benefits.\n\nOvercome Defenses.\n\nThe Bludgeoning, Piercing, and Slashing damage you deal always ignores Resistance.\n\nOverwhelming Strike.\n\nWhen you roll a 20 on the d20 for an attack roll, you can deal extra damage to the target equal to the ability score increased by this feat. The extra damage's type is the same as the attack's type.",
		"source": "Feat",
		"metadata": {
			"category": "Epic Boon",
			"prerequisite": [
				{
					"level": 19
				}
			],
			"ability": [
				{
					"from": [
						"strength",
						"dexterity"
					],
					"amount": 1,
					"count": 1,
					"max": 30
				}
			]
		}
	},
	"Boon of Spell Recall": {
		"name": "Boon of Spell Recall",
		"type": "Passive",
		"description": "You gain the following benefits.\n\nFree Casting.\n\nWhenever you cast a spell with a level 1-4 spell slot, roll 1d4. If the number you roll is the same as the slot's level, the slot isn't expended.",
		"source": "Feat",
		"metadata": {
			"category": "Epic Boon",
			"prerequisite": [
				{
					"level": 19,
					"spellcasting2020": true
				}
			],
			"ability": [
				{
					"from": [
						"intelligence",
						"wisdom",
						"charisma"
					],
					"amount": 1,
					"count": 1,
					"max": 30
				}
			]
		}
	},
	"Boon of the Night Spirit": {
		"name": "Boon of the Night Spirit",
		"type": "Passive",
		"description": "You gain the following benefits.\n\nMerge with Shadows.\n\nWhile within Dim Light or Darkness, you can give yourself the Invisible condition as a Bonus Action. The condition ends on you immediately after you take an action, a Bonus Action, or a Reaction.\n\nShadowy Form.\n\nWhile within Dim Light or Darkness, you have Resistance to all damage except Psychic and Radiant.",
		"source": "Feat",
		"metadata": {
			"category": "Epic Boon",
			"prerequisite": [
				{
					"level": 19
				}
			],
			"ability": [
				{
					"from": [
						"strength",
						"dexterity",
						"constitution",
						"intelligence",
						"wisdom",
						"charisma"
					],
					"amount": 1,
					"count": 1,
					"max": 30
				}
			]
		}
	},
	"Boon of Truesight": {
		"name": "Boon of Truesight",
		"type": "Passive",
		"description": "You gain the following benefits.\n\nTruesight.\n\nYou have Truesight with a range of 60 feet.",
		"source": "Feat",
		"metadata": {
			"category": "Epic Boon",
			"prerequisite": [
				{
					"level": 19
				}
			],
			"ability": [
				{
					"from": [
						"strength",
						"dexterity",
						"constitution",
						"intelligence",
						"wisdom",
						"charisma"
					],
					"amount": 1,
					"count": 1,
					"max": 30
				}
			]
		}
	},
	"Defense": {
		"name": "Defense",
		"type": "Passive",
		"description": "While you're wearing Light, Medium, or Heavy armor, you gain a +1 bonus to Armor Class.",
		"source": "Feat",
		"metadata": {
			"category": "Fighting Style",
			"prerequisite": [
				{
					"feature": [
						"Fighting Style"
					]
				}
			]
		},
		"modifiers": [
			{
				"target": "ac",
				"value": 1,
				"condition": {
					"isWearingArmor": true
				}
			}
		]
	},
	"Grappler": {
		"name": "Grappler",
		"type": "Passive",
		"description": "You gain the following benefits.\n\nPunch and Grab.\n\nWhen you hit a creature with an Unarmed Strike as part of the Attack action on your turn, you can use both the Damage and the Grapple option. You can use this benefit only once per turn.\n\nAttack Advantage.\n\nYou have Advantage on attack rolls against a creature Grappled by you.\n\nFast Wrestler.\n\nYou don't have to spend extra movement to move a creature Grappled by you if the creature is your size or smaller.",
		"source": "Feat",
		"metadata": {
			"category": "General",
			"prerequisite": [
				{
					"level": 4,
					"ability": [
						{
							"str": 13
						}
					]
				},
				{
					"level": 4,
					"ability": [
						{
							"dex": 13
						}
					]
				}
			],
			"ability": [
				{
					"from": [
						"strength",
						"dexterity"
					],
					"amount": 1,
					"count": 1,
					"max": 20
				}
			]
		}
	},
	"Great Weapon Fighting": {
		"name": "Great Weapon Fighting",
		"type": "Passive",
		"description": "When you roll damage for an attack you make with a Melee weapon that you are holding with two hands, you can treat any 1 or 2 on a damage die as a 3. The weapon must have the 2h or V property to gain this benefit.",
		"source": "Feat",
		"metadata": {
			"category": "Fighting Style",
			"prerequisite": [
				{
					"feature": [
						"Fighting Style"
					]
				}
			]
		}
	},
	"Magic Initiate": {
		"name": "Magic Initiate",
		"type": "Passive",
		"description": "You gain the following benefits.\n\nTwo Cantrips.\n\nYou learn two cantrips of your choice from the Cleric, Druid, or Wizard spell list. Intelligence, Wisdom, or Charisma is your spellcasting ability for this feat's spells (choose when you select this feat).\n\nLevel 1 Spell.\n\nChoose a level 1 spell from the same list you selected for this feat's cantrips. You always have that spell prepared. You can cast it once without a spell slot, and you regain the ability to cast it in that way when you finish a Long Rest. You can also cast the spell using any spell slots you have.\n\nSpell Change.\n\nWhenever you gain a new level, you can replace one of the spells you chose for this feat with a different spell of the same level from the chosen spell list.\n\nRepeatable.\n\nYou can take this feat more than once, but you must choose a different spell list each time.",
		"source": "Feat",
		"metadata": {
			"category": "Origin",
			"repeatable": true
		}
	},
	"Savage Attacker": {
		"name": "Savage Attacker",
		"type": "Passive",
		"description": "You've trained to deal particularly damaging strikes. Once per turn when you hit a target with a weapon, you can roll the weapon's damage dice twice and use either roll against the target.",
		"source": "Feat",
		"metadata": {
			"category": "Origin"
		}
	},
	"Skilled": {
		"name": "Skilled",
		"type": "Passive",
		"description": "You gain proficiency in any combination of three Skill List; Skills or tools of your choice.\n\nRepeatable.\n\nYou can take this feat more than once.",
		"source": "Feat",
		"metadata": {
			"category": "Origin",
			"repeatable": true
		}
	},
	"Two-Weapon Fighting": {
		"name": "Two-Weapon Fighting",
		"type": "Passive",
		"description": "When you make an extra attack as a result of using a weapon that has the L property, you can add your ability modifier to the damage of that attack if you aren't already adding it to the damage.",
		"source": "Feat",
		"metadata": {
			"category": "Fighting Style",
			"prerequisite": [
				{
					"feature": [
						"Fighting Style"
					]
				}
			]
		}
	},
};

export const XPHB_FEATS_BY_CATEGORY: Record<FeatCategory, Record<string, Feature>> = {
	"General": {
		"Ability Score Improvement": XPHB_FEATS["Ability Score Improvement"],
		"Grappler": XPHB_FEATS["Grappler"],
	},
	"Origin": {
		"Alert": XPHB_FEATS["Alert"],
		"Magic Initiate": XPHB_FEATS["Magic Initiate"],
		"Savage Attacker": XPHB_FEATS["Savage Attacker"],
		"Skilled": XPHB_FEATS["Skilled"],
	},
	"Fighting Style": {
		"Archery": XPHB_FEATS["Archery"],
		"Defense": XPHB_FEATS["Defense"],
		"Great Weapon Fighting": XPHB_FEATS["Great Weapon Fighting"],
		"Two-Weapon Fighting": XPHB_FEATS["Two-Weapon Fighting"],
	},
	"Epic Boon": {
		"Boon of Combat Prowess": XPHB_FEATS["Boon of Combat Prowess"],
		"Boon of Dimensional Travel": XPHB_FEATS["Boon of Dimensional Travel"],
		"Boon of Fate": XPHB_FEATS["Boon of Fate"],
		"Boon of Irresistible Offense": XPHB_FEATS["Boon of Irresistible Offense"],
		"Boon of Spell Recall": XPHB_FEATS["Boon of Spell Recall"],
		"Boon of the Night Spirit": XPHB_FEATS["Boon of the Night Spirit"],
		"Boon of Truesight": XPHB_FEATS["Boon of Truesight"],
	},
};
