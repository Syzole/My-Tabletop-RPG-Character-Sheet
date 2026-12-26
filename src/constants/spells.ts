/**
 * Generated from src/private-assets/sources/spells (PHB Sorcerer cantrips and 1st-level spells).
 * Do not edit by hand; regenerate from source data.
 */
import type { Spell } from "@/types/spell";

export const SORCERER_PHB_CANTRIPS: Record<string, Spell> = {
	"Acid Splash": {
		"name": "Acid Splash",
		"level": 0,
		"school": "Conjuration",
		"castingTime": {
			"type": "Action"
		},
		"range": {
			"type": "point",
			"distance": {
				"type": "feet",
				"amount": 60
			}
		},
		"components": {
			"verbal": true,
			"somatic": true
		},
		"duration": [
			{
				"type": "instant"
			}
		],
		"description": "You hurl a bubble of acid. Choose one creature you can see within range, or choose two creatures you can see within range that are within 5 feet of each other. A target must succeed on a Dexterity saving throw or take 1d6 acid damage.\n\nThis spell's damage increases by 1d6 when you reach 5th level (2d6), 11th level (3d6), and 17th level (4d6).",
		"damage": {
			"diceCount": 1,
			"diceValue": 6,
			"type": "acid"
		},
		"saveAbility": "dexterity",
		"scaling": {
			"mode": "characterLevel",
			"baseLevel": 0,
			"damageByLevel": {
				"1": {
					"diceCount": 1,
					"diceValue": 6
				},
				"5": {
					"diceCount": 2,
					"diceValue": 6
				},
				"11": {
					"diceCount": 3,
					"diceValue": 6
				},
				"17": {
					"diceCount": 4,
					"diceValue": 6
				}
			},
			"maxLevel": 17
		},
		"entries": [
			"You hurl a bubble of acid. Choose one creature you can see within range, or choose two creatures you can see within range that are within 5 feet of each other. A target must succeed on a Dexterity saving throw or take {@damage 1d6} acid damage.",
			"This spell's damage increases by {@damage 1d6} when you reach 5th level ({@damage 2d6}), 11th level ({@damage 3d6}), and 17th level ({@damage 4d6})."
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
	"Blade Ward": {
		"name": "Blade Ward",
		"level": 0,
		"school": "Abjuration",
		"castingTime": {
			"type": "Action"
		},
		"range": {
			"type": "point",
			"distance": {
				"type": "self"
			}
		},
		"components": {
			"verbal": true,
			"somatic": true
		},
		"duration": [
			{
				"type": "timed",
				"duration": {
					"type": "round",
					"amount": 1
				}
			}
		],
		"description": "You extend your hand and trace a sigil of warding in the air. Until the end of your next turn, you have resistance against bludgeoning, piercing, and slashing damage dealt by weapon attacks.",
		"entries": [
			"You extend your hand and trace a sigil of warding in the air. Until the end of your next turn, you have resistance against bludgeoning, piercing, and slashing damage dealt by weapon attacks."
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
	"Chill Touch": {
		"name": "Chill Touch",
		"level": 0,
		"school": "Necromancy",
		"castingTime": {
			"type": "Action"
		},
		"range": {
			"type": "point",
			"distance": {
				"type": "feet",
				"amount": 120
			}
		},
		"components": {
			"verbal": true,
			"somatic": true
		},
		"duration": [
			{
				"type": "timed",
				"duration": {
					"type": "round",
					"amount": 1
				}
			}
		],
		"description": "You create a ghostly, skeletal hand in the space of a creature within range. Make a ranged spell attack against the creature to assail it with the chill of the grave. On a hit, the target takes 1d8 necrotic damage, and it can't regain hit points until the start of your next turn. Until then, the hand clings to the target.\n\nIf you hit an undead target, it also has disadvantage on attack rolls against you until the end of your next turn.\n\nThis spell's damage increases by 1d8 when you reach 5th level (2d8), 11th level (3d8), and 17th level (4d8).",
		"damage": {
			"diceCount": 1,
			"diceValue": 8,
			"type": "necrotic"
		},
		"isAttackRoll": "ranged",
		"scaling": {
			"mode": "characterLevel",
			"baseLevel": 0,
			"damageByLevel": {
				"1": {
					"diceCount": 1,
					"diceValue": 8
				},
				"5": {
					"diceCount": 2,
					"diceValue": 8
				},
				"11": {
					"diceCount": 3,
					"diceValue": 8
				},
				"17": {
					"diceCount": 4,
					"diceValue": 8
				}
			},
			"maxLevel": 17
		},
		"entries": [
			"You create a ghostly, skeletal hand in the space of a creature within range. Make a ranged spell attack against the creature to assail it with the chill of the grave. On a hit, the target takes {@damage 1d8} necrotic damage, and it can't regain hit points until the start of your next turn. Until then, the hand clings to the target.",
			"If you hit an undead target, it also has disadvantage on attack rolls against you until the end of your next turn.",
			"This spell's damage increases by {@damage 1d8} when you reach 5th level ({@damage 2d8}), 11th level ({@damage 3d8}), and 17th level ({@damage 4d8})."
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
	"Dancing Lights": {
		"name": "Dancing Lights",
		"level": 0,
		"school": "Evocation",
		"castingTime": {
			"type": "Action"
		},
		"range": {
			"type": "point",
			"distance": {
				"type": "feet",
				"amount": 120
			}
		},
		"components": {
			"verbal": true,
			"somatic": true,
			"material": "a bit of phosphorus or wychwood, or a glowworm"
		},
		"duration": [
			{
				"type": "timed",
				"duration": {
					"type": "minute",
					"amount": 1
				},
				"concentration": true
			}
		],
		"description": "You create up to four torch-sized lights within range, making them appear as torches, lanterns, or glowing orbs that hover in the air for the duration. You can also combine the four lights into one glowing vaguely humanoid form of Medium size. Whichever form you choose, each light sheds dim light in a 10-foot radius.\n\nAs a bonus action on your turn, you can move the lights up to 60 feet to a new spot within range. A light must be within 20 feet of another light created by this spell, and a light winks out if it exceeds the spell's range.",
		"entries": [
			"You create up to four torch-sized lights within range, making them appear as torches, lanterns, or glowing orbs that hover in the air for the duration. You can also combine the four lights into one glowing vaguely humanoid form of Medium size. Whichever form you choose, each light sheds dim light in a 10-foot radius.",
			"As a bonus action on your turn, you can move the lights up to 60 feet to a new spot within range. A light must be within 20 feet of another light created by this spell, and a light winks out if it exceeds the spell's range."
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
	"Fire Bolt": {
		"name": "Fire Bolt",
		"level": 0,
		"school": "Evocation",
		"castingTime": {
			"type": "Action"
		},
		"range": {
			"type": "point",
			"distance": {
				"type": "feet",
				"amount": 120
			}
		},
		"components": {
			"verbal": true,
			"somatic": true
		},
		"duration": [
			{
				"type": "instant"
			}
		],
		"description": "You hurl a mote of fire at a creature or object within range. Make a ranged spell attack against the target. On a hit, the target takes 1d10 fire damage. A flammable object hit by this spell ignites if it isn't being worn or carried.\n\nThis spell's damage increases by 1d10 when you reach 5th level (2d10), 11th level (3d10), and 17th level (4d10).",
		"damage": {
			"diceCount": 1,
			"diceValue": 10,
			"type": "fire"
		},
		"isAttackRoll": "ranged",
		"scaling": {
			"mode": "characterLevel",
			"baseLevel": 0,
			"damageByLevel": {
				"1": {
					"diceCount": 1,
					"diceValue": 10
				},
				"5": {
					"diceCount": 2,
					"diceValue": 10
				},
				"11": {
					"diceCount": 3,
					"diceValue": 10
				},
				"17": {
					"diceCount": 4,
					"diceValue": 10
				}
			},
			"maxLevel": 17
		},
		"entries": [
			"You hurl a mote of fire at a creature or object within range. Make a ranged spell attack against the target. On a hit, the target takes {@damage 1d10} fire damage. A flammable object hit by this spell ignites if it isn't being worn or carried.",
			"This spell's damage increases by {@damage 1d10} when you reach 5th level ({@damage 2d10}), 11th level ({@damage 3d10}), and 17th level ({@damage 4d10})."
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
	"Friends": {
		"name": "Friends",
		"level": 0,
		"school": "Enchantment",
		"castingTime": {
			"type": "Action"
		},
		"range": {
			"type": "point",
			"distance": {
				"type": "self"
			}
		},
		"components": {
			"verbal": false,
			"somatic": true,
			"material": "a small amount of makeup applied to the face as this spell is cast"
		},
		"duration": [
			{
				"type": "timed",
				"duration": {
					"type": "minute",
					"amount": 1
				},
				"concentration": true
			}
		],
		"description": "For the duration, you have advantage on all Charisma checks directed at one creature of your choice that isn't hostile toward you. When the spell ends, the creature realizes that you used magic to influence its mood and becomes hostile toward you. A creature prone to violence might attack you. Another creature might seek retribution in other ways (at the DM's discretion), depending on the nature of your interaction with it.",
		"entries": [
			"For the duration, you have advantage on all Charisma checks directed at one creature of your choice that isn't hostile toward you. When the spell ends, the creature realizes that you used magic to influence its mood and becomes hostile toward you. A creature prone to violence might attack you. Another creature might seek retribution in other ways (at the DM's discretion), depending on the nature of your interaction with it."
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
	"Light": {
		"name": "Light",
		"level": 0,
		"school": "Evocation",
		"castingTime": {
			"type": "Action"
		},
		"range": {
			"type": "point",
			"distance": {
				"type": "touch"
			}
		},
		"components": {
			"verbal": true,
			"somatic": false,
			"material": "a firefly or phosphorescent moss"
		},
		"duration": [
			{
				"type": "timed",
				"duration": {
					"type": "hour",
					"amount": 1
				}
			}
		],
		"description": "You touch one object that is no larger than 10 feet in any dimension. Until the spell ends, the object sheds bright light in a 20-foot radius and dim light for an additional 20 feet. The light can be colored as you like. Completely covering the object with something opaque blocks the light. The spell ends if you cast it again or dismiss it as an action.\n\nIf you target an object held or worn by a hostile creature, that creature must succeed on a Dexterity saving throw to avoid the spell.",
		"saveAbility": "dexterity",
		"entries": [
			"You touch one object that is no larger than 10 feet in any dimension. Until the spell ends, the object sheds bright light in a 20-foot radius and dim light for an additional 20 feet. The light can be colored as you like. Completely covering the object with something opaque blocks the light. The spell ends if you cast it again or dismiss it as an action.",
			"If you target an object held or worn by a hostile creature, that creature must succeed on a Dexterity saving throw to avoid the spell."
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
	"Mage Hand": {
		"name": "Mage Hand",
		"level": 0,
		"school": "Conjuration",
		"castingTime": {
			"type": "Action"
		},
		"range": {
			"type": "point",
			"distance": {
				"type": "feet",
				"amount": 30
			}
		},
		"components": {
			"verbal": true,
			"somatic": true
		},
		"duration": [
			{
				"type": "timed",
				"duration": {
					"type": "minute",
					"amount": 1
				}
			}
		],
		"description": "A spectral, floating hand appears at a point you choose within range. The hand lasts for the duration or until you dismiss it as an action. The hand vanishes if it is ever more than 30 feet away from you or if you cast this spell again.\n\nYou can use your action to control the hand. You can use the hand to manipulate an object, open an unlocked door or container, stow or retrieve an item from an open container, or pour the contents out of a vial. You can move the hand up to 30 feet each time you use it.\n\nThe hand can't attack, activate magic items, or carry more than 10 pounds.",
		"entries": [
			"A spectral, floating hand appears at a point you choose within range. The hand lasts for the duration or until you dismiss it as an action. The hand vanishes if it is ever more than 30 feet away from you or if you cast this spell again.",
			"You can use your action to control the hand. You can use the hand to manipulate an object, open an unlocked door or container, stow or retrieve an item from an open container, or pour the contents out of a vial. You can move the hand up to 30 feet each time you use it.",
			"The hand can't attack, activate magic items, or carry more than 10 pounds."
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
	"Mending": {
		"name": "Mending",
		"level": 0,
		"school": "Transmutation",
		"castingTime": {
			"type": "Minute",
			"amount": 1
		},
		"range": {
			"type": "point",
			"distance": {
				"type": "touch"
			}
		},
		"components": {
			"verbal": true,
			"somatic": true,
			"material": "two lodestones"
		},
		"duration": [
			{
				"type": "instant"
			}
		],
		"description": "This spell repairs a single break or tear in an object you touch, such as broken chain link, two halves of a broken key, a torn cloak, or a leaking wineskin. As long as the break or tear is no larger than 1 foot in any dimension, you mend it, leaving no trace of the former damage.\n\nThis spell can physically repair a magic item or construct, but the spell can't restore magic to such an object.",
		"entries": [
			"This spell repairs a single break or tear in an object you touch, such as broken chain link, two halves of a broken key, a torn cloak, or a leaking wineskin. As long as the break or tear is no larger than 1 foot in any dimension, you mend it, leaving no trace of the former damage.",
			"This spell can physically repair a magic item or construct, but the spell can't restore magic to such an object."
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
	"Message": {
		"name": "Message",
		"level": 0,
		"school": "Transmutation",
		"castingTime": {
			"type": "Action"
		},
		"range": {
			"type": "point",
			"distance": {
				"type": "feet",
				"amount": 120
			}
		},
		"components": {
			"verbal": true,
			"somatic": true,
			"material": "a short piece of copper wire"
		},
		"duration": [
			{
				"type": "timed",
				"duration": {
					"type": "round",
					"amount": 1
				}
			}
		],
		"description": "You point your finger toward a creature within range and whisper a message. The target (and only the target) hears the message and can reply in a whisper that only you can hear.\n\nYou can cast this spell through solid objects if you are familiar with the target and know it is beyond the barrier. Magical silence, 1 foot of stone, 1 inch of common metal, a thin sheet of lead, or 3 feet of wood blocks the spell. The spell doesn't have to follow a straight line and can travel freely around corners or through openings.",
		"entries": [
			"You point your finger toward a creature within range and whisper a message. The target (and only the target) hears the message and can reply in a whisper that only you can hear.",
			"You can cast this spell through solid objects if you are familiar with the target and know it is beyond the barrier. Magical silence, 1 foot of stone, 1 inch of common metal, a thin sheet of lead, or 3 feet of wood blocks the spell. The spell doesn't have to follow a straight line and can travel freely around corners or through openings."
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
	"Minor Illusion": {
		"name": "Minor Illusion",
		"level": 0,
		"school": "Illusion",
		"castingTime": {
			"type": "Action"
		},
		"range": {
			"type": "point",
			"distance": {
				"type": "feet",
				"amount": 30
			}
		},
		"components": {
			"verbal": false,
			"somatic": true,
			"material": "a bit of fleece"
		},
		"duration": [
			{
				"type": "timed",
				"duration": {
					"type": "minute",
					"amount": 1
				}
			}
		],
		"description": "You create a sound or an image of an object within range that lasts for the duration. The illusion also ends if you dismiss it as an action or cast this spell again.\n\nIf you create a sound, its volume can range from a whisper to a scream. It can be your voice, someone else's voice, a lion's roar, a beating of drums, or any other sound you choose. The sound continues unabated throughout the duration, or you can make discrete sounds at different times before the spell ends.\n\nIf you create an image of an object—such as a chair, muddy footprints, or a small chest—it must be no larger than a 5-foot cube. The image can't create sound, light, smell, or any other sensory effect. Physical interaction with the image reveals it to be an illusion, because things can pass through it.\n\nIf a creature uses its action to examine the sound or image, the creature can determine that it is an illusion with a successful Intelligence (Investigation) check against your spell save DC. If a creature discerns the illusion for what it is, the illusion becomes faint to the creature.",
		"entries": [
			"You create a sound or an image of an object within range that lasts for the duration. The illusion also ends if you dismiss it as an action or cast this spell again.",
			"If you create a sound, its volume can range from a whisper to a scream. It can be your voice, someone else's voice, a lion's roar, a beating of drums, or any other sound you choose. The sound continues unabated throughout the duration, or you can make discrete sounds at different times before the spell ends.",
			"If you create an image of an object—such as a chair, muddy footprints, or a small chest—it must be no larger than a 5-foot cube. The image can't create sound, light, smell, or any other sensory effect. Physical interaction with the image reveals it to be an illusion, because things can pass through it.",
			"If a creature uses its action to examine the sound or image, the creature can determine that it is an illusion with a successful Intelligence ({@skill Investigation}) check against your spell save DC. If a creature discerns the illusion for what it is, the illusion becomes faint to the creature."
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
	"Poison Spray": {
		"name": "Poison Spray",
		"level": 0,
		"school": "Conjuration",
		"castingTime": {
			"type": "Action"
		},
		"range": {
			"type": "point",
			"distance": {
				"type": "feet",
				"amount": 10
			}
		},
		"components": {
			"verbal": true,
			"somatic": true
		},
		"duration": [
			{
				"type": "instant"
			}
		],
		"description": "You extend your hand toward a creature you can see within range and project a puff of noxious gas from your palm. The creature must succeed on a Constitution saving throw or take 1d12 poison damage.\n\nThis spell's damage increases by 1d12 when you reach 5th level (2d12), 11th level (3d12), and 17th level (4d12).",
		"damage": {
			"diceCount": 1,
			"diceValue": 12,
			"type": "poison"
		},
		"saveAbility": "constitution",
		"scaling": {
			"mode": "characterLevel",
			"baseLevel": 0,
			"damageByLevel": {
				"1": {
					"diceCount": 1,
					"diceValue": 12
				},
				"5": {
					"diceCount": 2,
					"diceValue": 12
				},
				"11": {
					"diceCount": 3,
					"diceValue": 12
				},
				"17": {
					"diceCount": 4,
					"diceValue": 12
				}
			},
			"maxLevel": 17
		},
		"entries": [
			"You extend your hand toward a creature you can see within range and project a puff of noxious gas from your palm. The creature must succeed on a Constitution saving throw or take {@damage 1d12} poison damage.",
			"This spell's damage increases by {@damage 1d12} when you reach 5th level ({@damage 2d12}), 11th level ({@damage 3d12}), and 17th level ({@damage 4d12})."
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
	"Prestidigitation": {
		"name": "Prestidigitation",
		"level": 0,
		"school": "Transmutation",
		"castingTime": {
			"type": "Action"
		},
		"range": {
			"type": "point",
			"distance": {
				"type": "feet",
				"amount": 10
			}
		},
		"components": {
			"verbal": true,
			"somatic": true
		},
		"duration": [
			{
				"type": "timed",
				"duration": {
					"type": "hour",
					"amount": 1
				}
			}
		],
		"description": "This spell is a minor magical trick that novice spellcasters use for practice. You create one of the following magical effects within range:\n\n- You create an instantaneous, harmless sensory effect, such as a shower of sparks, a puff of wind, faint musical notes, or an odd odor.\n\n- You instantaneously light or snuff out a candle, a torch, or a small campfire.\n\n- You instantaneously clean or soil an object no larger than 1 cubic foot.\n\n- You chill, warm, or flavor up to 1 cubic foot of nonliving material for 1 hour.\n\n- You make a color, a small mark, or a symbol appear on an object or a surface for 1 hour.\n\n- You create a nonmagical trinket or an illusory image that can fit in your hand and that lasts until the end of your next turn.\n\nIf you cast this spell multiple times, you can have up to three of its non-instantaneous effects active at a time, and you can dismiss such an effect as an action.",
		"entries": [
			"This spell is a minor magical trick that novice spellcasters use for practice. You create one of the following magical effects within range:",
			{
				"type": "list",
				"items": [
					"You create an instantaneous, harmless sensory effect, such as a shower of sparks, a puff of wind, faint musical notes, or an odd odor.",
					"You instantaneously light or snuff out a candle, a torch, or a small campfire.",
					"You instantaneously clean or soil an object no larger than 1 cubic foot.",
					"You chill, warm, or flavor up to 1 cubic foot of nonliving material for 1 hour.",
					"You make a color, a small mark, or a symbol appear on an object or a surface for 1 hour.",
					"You create a nonmagical trinket or an illusory image that can fit in your hand and that lasts until the end of your next turn."
				]
			},
			"If you cast this spell multiple times, you can have up to three of its non-instantaneous effects active at a time, and you can dismiss such an effect as an action."
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
	"Ray of Frost": {
		"name": "Ray of Frost",
		"level": 0,
		"school": "Evocation",
		"castingTime": {
			"type": "Action"
		},
		"range": {
			"type": "point",
			"distance": {
				"type": "feet",
				"amount": 60
			}
		},
		"components": {
			"verbal": true,
			"somatic": true
		},
		"duration": [
			{
				"type": "instant"
			}
		],
		"description": "A frigid beam of blue-white light streaks toward a creature within range. Make a ranged spell attack against the target. On a hit, it takes 1d8 cold damage, and its speed is reduced by 10 feet until the start of your next turn.\n\nThe spell's damage increases by 1d8 when you reach 5th level (2d8), 11th level (3d8), and 17th level (4d8).",
		"damage": {
			"diceCount": 1,
			"diceValue": 8,
			"type": "cold"
		},
		"isAttackRoll": "ranged",
		"scaling": {
			"mode": "characterLevel",
			"baseLevel": 0,
			"damageByLevel": {
				"1": {
					"diceCount": 1,
					"diceValue": 8
				},
				"5": {
					"diceCount": 2,
					"diceValue": 8
				},
				"11": {
					"diceCount": 3,
					"diceValue": 8
				},
				"17": {
					"diceCount": 4,
					"diceValue": 8
				}
			},
			"maxLevel": 17
		},
		"entries": [
			"A frigid beam of blue-white light streaks toward a creature within range. Make a ranged spell attack against the target. On a hit, it takes {@damage 1d8} cold damage, and its speed is reduced by 10 feet until the start of your next turn.",
			"The spell's damage increases by {@damage 1d8} when you reach 5th level ({@damage 2d8}), 11th level ({@damage 3d8}), and 17th level ({@damage 4d8})."
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
	"Shocking Grasp": {
		"name": "Shocking Grasp",
		"level": 0,
		"school": "Evocation",
		"castingTime": {
			"type": "Action"
		},
		"range": {
			"type": "point",
			"distance": {
				"type": "touch"
			}
		},
		"components": {
			"verbal": true,
			"somatic": true
		},
		"duration": [
			{
				"type": "instant"
			}
		],
		"description": "Lightning springs from your hand to deliver a shock to a creature you try to touch. Make a melee spell attack against the target. You have advantage on the attack roll if the target is wearing armor made of metal. On a hit, the target takes 1d8 lightning damage, and it can't take reactions until the start of its next turn.\n\nThe spell's damage increases by 1d8 when you reach 5th level (2d8), 11th level (3d8), and 17th level (4d8).",
		"damage": {
			"diceCount": 1,
			"diceValue": 8,
			"type": "lightning"
		},
		"isAttackRoll": "melee",
		"scaling": {
			"mode": "characterLevel",
			"baseLevel": 0,
			"damageByLevel": {
				"1": {
					"diceCount": 1,
					"diceValue": 8
				},
				"5": {
					"diceCount": 2,
					"diceValue": 8
				},
				"11": {
					"diceCount": 3,
					"diceValue": 8
				},
				"17": {
					"diceCount": 4,
					"diceValue": 8
				}
			},
			"maxLevel": 17
		},
		"entries": [
			"Lightning springs from your hand to deliver a shock to a creature you try to touch. Make a melee spell attack against the target. You have advantage on the attack roll if the target is wearing armor made of metal. On a hit, the target takes {@damage 1d8} lightning damage, and it can't take reactions until the start of its next turn.",
			"The spell's damage increases by {@damage 1d8} when you reach 5th level ({@damage 2d8}), 11th level ({@damage 3d8}), and 17th level ({@damage 4d8})."
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
	"True Strike": {
		"name": "True Strike",
		"level": 0,
		"school": "Divination",
		"castingTime": {
			"type": "Action"
		},
		"range": {
			"type": "point",
			"distance": {
				"type": "feet",
				"amount": 30
			}
		},
		"components": {
			"verbal": false,
			"somatic": true
		},
		"duration": [
			{
				"type": "timed",
				"duration": {
					"type": "round",
					"amount": 1
				},
				"concentration": true
			}
		],
		"description": "You extend your hand and point a finger at a target in range. Your magic grants you a brief insight into the target's defenses. On your next turn, you gain advantage on your first attack roll against the target, provided that this spell hasn't ended.",
		"entries": [
			"You extend your hand and point a finger at a target in range. Your magic grants you a brief insight into the target's defenses. On your next turn, you gain advantage on your first attack roll against the target, provided that this spell hasn't ended."
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
};

export const SORCERER_PHB_LEVEL_1_SPELLS: Record<string, Spell> = {
	"Burning Hands": {
		"name": "Burning Hands",
		"level": 1,
		"school": "Evocation",
		"castingTime": {
			"type": "Action"
		},
		"range": {
			"type": "cone",
			"distance": {
				"type": "feet",
				"amount": 15
			}
		},
		"components": {
			"verbal": true,
			"somatic": true
		},
		"duration": [
			{
				"type": "instant"
			}
		],
		"description": "As you hold your hands with thumbs touching and fingers spread, a thin sheet of flames shoots forth from your outstretched fingertips. Each creature in a 15-foot cone must make a Dexterity saving throw. A creature takes 3d6 fire damage on a failed save, or half as much damage on a successful one.\n\nThe fire ignites any flammable objects in the area that aren't being worn or carried.\n\nAt Higher Levels.\nWhen you cast this spell using a spell slot of 2nd level or higher, the damage increases by 3d6 for each slot level above 1st.",
		"damage": {
			"diceCount": 3,
			"diceValue": 6,
			"type": "fire"
		},
		"saveAbility": "dexterity",
		"entries": [
			"As you hold your hands with thumbs touching and fingers spread, a thin sheet of flames shoots forth from your outstretched fingertips. Each creature in a 15-foot cone must make a Dexterity saving throw. A creature takes {@damage 3d6} fire damage on a failed save, or half as much damage on a successful one.",
			"The fire ignites any flammable objects in the area that aren't being worn or carried."
		],
		"entriesHigherLevel": [
			{
				"type": "entries",
				"name": "At Higher Levels",
				"entries": [
					"When you cast this spell using a spell slot of 2nd level or higher, the damage increases by {@scaledamage 3d6|1-9|1d6} for each slot level above 1st."
				]
			}
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
	"Charm Person": {
		"name": "Charm Person",
		"level": 1,
		"school": "Enchantment",
		"castingTime": {
			"type": "Action"
		},
		"range": {
			"type": "point",
			"distance": {
				"type": "feet",
				"amount": 30
			}
		},
		"components": {
			"verbal": true,
			"somatic": true
		},
		"duration": [
			{
				"type": "timed",
				"duration": {
					"type": "hour",
					"amount": 1
				}
			}
		],
		"description": "You attempt to charm a humanoid you can see within range. It must make a Wisdom saving throw, and does so with advantage if you or your companions are fighting it. If it fails the saving throw, it is charmed by you until the spell ends or until you or your companions do anything harmful to it. The charmed creature regards you as a friendly acquaintance. When the spell ends, the creature knows it was charmed by you.\n\nAt Higher Levels.\nWhen you cast this spell using a spell slot of 2nd level or higher, you can target one additional creature for each slot level above 1st. The creatures must be within 30 feet of each other when you target them.",
		"saveAbility": "wisdom",
		"entries": [
			"You attempt to charm a humanoid you can see within range. It must make a Wisdom saving throw, and does so with advantage if you or your companions are fighting it. If it fails the saving throw, it is {@condition charmed} by you until the spell ends or until you or your companions do anything harmful to it. The {@condition charmed} creature regards you as a friendly acquaintance. When the spell ends, the creature knows it was {@condition charmed} by you."
		],
		"entriesHigherLevel": [
			{
				"type": "entries",
				"name": "At Higher Levels",
				"entries": [
					"When you cast this spell using a spell slot of 2nd level or higher, you can target one additional creature for each slot level above 1st. The creatures must be within 30 feet of each other when you target them."
				]
			}
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
	"Chromatic Orb": {
		"name": "Chromatic Orb",
		"level": 1,
		"school": "Evocation",
		"castingTime": {
			"type": "Action"
		},
		"range": {
			"type": "point",
			"distance": {
				"type": "feet",
				"amount": 90
			}
		},
		"components": {
			"verbal": true,
			"somatic": true,
			"material": "a diamond worth at least 50 gp"
		},
		"duration": [
			{
				"type": "instant"
			}
		],
		"description": "You hurl a 4-inch-diameter sphere of energy at a creature that you can see within range. You choose acid, cold, fire, lightning, poison, or thunder for the type of orb you create, and then make a ranged spell attack against the target. If the attack hits, the creature takes 3d8 damage of the type you chose.\n\nAt Higher Levels.\nWhen you cast this spell using a spell slot of 2nd level or higher, the damage increases by 3d8 for each slot level above 1st.",
		"damage": {
			"diceCount": 3,
			"diceValue": 8,
			"type": "acid"
		},
		"isAttackRoll": "ranged",
		"entries": [
			"You hurl a 4-inch-diameter sphere of energy at a creature that you can see within range. You choose acid, cold, fire, lightning, poison, or thunder for the type of orb you create, and then make a ranged spell attack against the target. If the attack hits, the creature takes {@damage 3d8} damage of the type you chose."
		],
		"entriesHigherLevel": [
			{
				"type": "entries",
				"name": "At Higher Levels",
				"entries": [
					"When you cast this spell using a spell slot of 2nd level or higher, the damage increases by {@scaledamage 3d8|1-9|1d8} for each slot level above 1st."
				]
			}
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
	"Color Spray": {
		"name": "Color Spray",
		"level": 1,
		"school": "Illusion",
		"castingTime": {
			"type": "Action"
		},
		"range": {
			"type": "cone",
			"distance": {
				"type": "feet",
				"amount": 15
			}
		},
		"components": {
			"verbal": true,
			"somatic": true,
			"material": "a pinch of powder or sand that is colored red, yellow, and blue"
		},
		"duration": [
			{
				"type": "timed",
				"duration": {
					"type": "round",
					"amount": 1
				}
			}
		],
		"description": "A dazzling array of flashing, colored light springs from your hand. Roll 6d10; the total is how many hit points of creatures this spell can effect. Creatures in a 15-foot cone originating from you are affected in ascending order of their current hit points (ignoring unconscious creatures and creatures that can't see).\n\nStarting with the creature that has the lowest current hit points, each creature affected by this spell is blinded until the end of your next turn. Subtract each creature's hit points from the total before moving on to the creature with the next lowest hit points. A creature's hit points must be equal to or less than the remaining total for that creature to be affected.\n\nAt Higher Levels.\nWhen you cast this spell using a spell slot of 2nd level or higher, roll an additional 6d10 for each slot level above 1st.",
		"entries": [
			"A dazzling array of flashing, colored light springs from your hand. Roll {@dice 6d10}; the total is how many hit points of creatures this spell can effect. Creatures in a 15-foot cone originating from you are affected in ascending order of their current hit points (ignoring {@condition unconscious} creatures and creatures that can't see).",
			"Starting with the creature that has the lowest current hit points, each creature affected by this spell is {@condition blinded} until the end of your next turn. Subtract each creature's hit points from the total before moving on to the creature with the next lowest hit points. A creature's hit points must be equal to or less than the remaining total for that creature to be affected."
		],
		"entriesHigherLevel": [
			{
				"type": "entries",
				"name": "At Higher Levels",
				"entries": [
					"When you cast this spell using a spell slot of 2nd level or higher, roll an additional {@scaledice 6d10|1-9|2d10} for each slot level above 1st."
				]
			}
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
	"Comprehend Languages": {
		"name": "Comprehend Languages",
		"level": 1,
		"school": "Divination",
		"castingTime": {
			"type": "Action"
		},
		"range": {
			"type": "point",
			"distance": {
				"type": "self"
			}
		},
		"components": {
			"verbal": true,
			"somatic": true,
			"material": "a pinch of soot and salt"
		},
		"duration": [
			{
				"type": "timed",
				"duration": {
					"type": "hour",
					"amount": 1
				}
			}
		],
		"description": "For the duration, you understand the literal meaning of any spoken language that you hear. You also understand any written language that you see, but you must be touching the surface on which the words are written. It takes about 1 minute to read one page of text.\n\nThis spell doesn't decode secret messages in a text or a glyph, such as an arcane sigil, that isn't part of a written language.",
		"ritual": true,
		"entries": [
			"For the duration, you understand the literal meaning of any spoken language that you hear. You also understand any written language that you see, but you must be touching the surface on which the words are written. It takes about 1 minute to read one page of text.",
			"This spell doesn't decode secret messages in a text or a glyph, such as an arcane sigil, that isn't part of a written language."
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
	"Detect Magic": {
		"name": "Detect Magic",
		"level": 1,
		"school": "Divination",
		"castingTime": {
			"type": "Action"
		},
		"range": {
			"type": "point",
			"distance": {
				"type": "self"
			}
		},
		"components": {
			"verbal": true,
			"somatic": true
		},
		"duration": [
			{
				"type": "timed",
				"duration": {
					"type": "minute",
					"amount": 10
				},
				"concentration": true
			}
		],
		"description": "For the duration, you sense the presence of magic within 30 feet of you. If you sense magic in this way, you can use your action to see a faint aura around any visible creature or object in the area that bears magic, and you learn its school of magic, if any.\n\nThe spell can penetrate most barriers, but it is blocked by 1 foot of stone, 1 inch of common metal, a thin sheet of lead, or 3 feet of wood or dirt.",
		"ritual": true,
		"entries": [
			"For the duration, you sense the presence of magic within 30 feet of you. If you sense magic in this way, you can use your action to see a faint aura around any visible creature or object in the area that bears magic, and you learn its {@book school of magic|PHB|10|The Schools of Magic}, if any.",
			"The spell can penetrate most barriers, but it is blocked by 1 foot of stone, 1 inch of common metal, a thin sheet of lead, or 3 feet of wood or dirt."
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
	"Disguise Self": {
		"name": "Disguise Self",
		"level": 1,
		"school": "Illusion",
		"castingTime": {
			"type": "Action"
		},
		"range": {
			"type": "point",
			"distance": {
				"type": "self"
			}
		},
		"components": {
			"verbal": true,
			"somatic": true
		},
		"duration": [
			{
				"type": "timed",
				"duration": {
					"type": "hour",
					"amount": 1
				}
			}
		],
		"description": "You make yourself—including your clothing, armor, weapons, and other belongings on your person—look different until the spell ends or until you use your action to dismiss it. You can seem 1 foot shorter or taller and can appear thin, fat, or in between. You can't change your body type, so you must adopt a form that has the same basic arrangement of limbs. Otherwise, the extent of the illusion is up to you.\n\nThe changes wrought by this spell fail to hold up to physical inspection. For example, if you use this spell to add a hat to your outfit, objects pass through the hat, and anyone who touches it would feel nothing or would feel your head and hair. If you use this spell to appear thinner than you are, the hand of someone who reaches out to touch you would bump into you while it was seemingly still in midair.\n\nTo discern that you are disguised, a creature can use its action to inspect your appearance and must succeed on an Intelligence (Investigation) check against your spell save DC.",
		"entries": [
			"You make yourself—including your clothing, armor, weapons, and other belongings on your person—look different until the spell ends or until you use your action to dismiss it. You can seem 1 foot shorter or taller and can appear thin, fat, or in between. You can't change your body type, so you must adopt a form that has the same basic arrangement of limbs. Otherwise, the extent of the illusion is up to you.",
			"The changes wrought by this spell fail to hold up to physical inspection. For example, if you use this spell to add a hat to your outfit, objects pass through the hat, and anyone who touches it would feel nothing or would feel your head and hair. If you use this spell to appear thinner than you are, the hand of someone who reaches out to touch you would bump into you while it was seemingly still in midair.",
			"To discern that you are disguised, a creature can use its action to inspect your appearance and must succeed on an Intelligence ({@skill Investigation}) check against your spell save DC."
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
	"Expeditious Retreat": {
		"name": "Expeditious Retreat",
		"level": 1,
		"school": "Transmutation",
		"castingTime": {
			"type": "Bonus Action"
		},
		"range": {
			"type": "point",
			"distance": {
				"type": "self"
			}
		},
		"components": {
			"verbal": true,
			"somatic": true
		},
		"duration": [
			{
				"type": "timed",
				"duration": {
					"type": "minute",
					"amount": 10
				},
				"concentration": true
			}
		],
		"description": "This spell allows you to move at an incredible pace. When you cast this spell, and then as a bonus action on each of your turns until the spell ends, you can take the Dash action.",
		"entries": [
			"This spell allows you to move at an incredible pace. When you cast this spell, and then as a bonus action on each of your turns until the spell ends, you can take the {@action Dash} action."
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
	"False Life": {
		"name": "False Life",
		"level": 1,
		"school": "Necromancy",
		"castingTime": {
			"type": "Action"
		},
		"range": {
			"type": "point",
			"distance": {
				"type": "self"
			}
		},
		"components": {
			"verbal": true,
			"somatic": true,
			"material": "a small amount of alcohol or distilled spirits"
		},
		"duration": [
			{
				"type": "timed",
				"duration": {
					"type": "hour",
					"amount": 1
				}
			}
		],
		"description": "Bolstering yourself with a necromantic facsimile of life, you gain 1d4 + 4 temporary hit points for the duration.\n\nAt Higher Levels.\nWhen you cast this spell using a spell slot of 2nd level or higher, you gain 5 additional temporary hit points for each slot level above 1st.",
		"entries": [
			"Bolstering yourself with a necromantic facsimile of life, you gain {@dice 1d4 + 4} temporary hit points for the duration."
		],
		"entriesHigherLevel": [
			{
				"type": "entries",
				"name": "At Higher Levels",
				"entries": [
					"When you cast this spell using a spell slot of 2nd level or higher, you gain 5 additional temporary hit points for each slot level above 1st."
				]
			}
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
	"Feather Fall": {
		"name": "Feather Fall",
		"level": 1,
		"school": "Transmutation",
		"castingTime": {
			"type": "Reaction"
		},
		"range": {
			"type": "point",
			"distance": {
				"type": "feet",
				"amount": 60
			}
		},
		"components": {
			"verbal": true,
			"somatic": false,
			"material": "a small feather or a piece of down"
		},
		"duration": [
			{
				"type": "timed",
				"duration": {
					"type": "minute",
					"amount": 1
				}
			}
		],
		"description": "Choose up to five falling creatures within range. A falling creature's rate of descent slows to 60 feet per round until the spell ends. If the creature lands before the spell ends, it takes no falling damage and can land on its feet, and the spell ends for that creature.",
		"entries": [
			"Choose up to five falling creatures within range. A falling creature's rate of descent slows to 60 feet per round until the spell ends. If the creature lands before the spell ends, it takes no falling damage and can land on its feet, and the spell ends for that creature."
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
	"Fog Cloud": {
		"name": "Fog Cloud",
		"level": 1,
		"school": "Conjuration",
		"castingTime": {
			"type": "Action"
		},
		"range": {
			"type": "point",
			"distance": {
				"type": "feet",
				"amount": 120
			}
		},
		"components": {
			"verbal": true,
			"somatic": true
		},
		"duration": [
			{
				"type": "timed",
				"duration": {
					"type": "hour",
					"amount": 1
				},
				"concentration": true
			}
		],
		"description": "You create a 20-foot-radius sphere of fog centered on a point within range. The sphere spreads around corners, and its area is Vision and Light. It lasts for the duration or until a wind of moderate or greater speed (at least 10 miles per hour) disperses it.\n\nAt Higher Levels.\nWhen you cast this spell using a spell slot of 2nd level or higher, the radius of the fog increases by 20 feet for each slot level above 1st.",
		"entries": [
			"You create a 20-foot-radius sphere of fog centered on a point within range. The sphere spreads around corners, and its area is {@quickref Vision and Light|PHB|2||heavily obscured}. It lasts for the duration or until a wind of moderate or greater speed (at least 10 miles per hour) disperses it."
		],
		"entriesHigherLevel": [
			{
				"type": "entries",
				"name": "At Higher Levels",
				"entries": [
					"When you cast this spell using a spell slot of 2nd level or higher, the radius of the fog increases by 20 feet for each slot level above 1st."
				]
			}
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
	"Jump": {
		"name": "Jump",
		"level": 1,
		"school": "Transmutation",
		"castingTime": {
			"type": "Action"
		},
		"range": {
			"type": "point",
			"distance": {
				"type": "touch"
			}
		},
		"components": {
			"verbal": true,
			"somatic": true,
			"material": "a grasshopper's hind leg"
		},
		"duration": [
			{
				"type": "timed",
				"duration": {
					"type": "minute",
					"amount": 1
				}
			}
		],
		"description": "You touch a creature. The creature's jump distance is tripled until the spell ends.",
		"entries": [
			"You touch a creature. The creature's {@book jump distance|phb|8|Jumping} is tripled until the spell ends."
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
	"Mage Armor": {
		"name": "Mage Armor",
		"level": 1,
		"school": "Abjuration",
		"castingTime": {
			"type": "Action"
		},
		"range": {
			"type": "point",
			"distance": {
				"type": "touch"
			}
		},
		"components": {
			"verbal": true,
			"somatic": true,
			"material": "a piece of cured leather"
		},
		"duration": [
			{
				"type": "timed",
				"duration": {
					"type": "hour",
					"amount": 8
				}
			}
		],
		"description": "You touch a willing creature who isn't wearing armor, and a protective magical force surrounds it until the spell ends. The target's base AC becomes 13 + its Dexterity modifier. The spell ends if the target dons armor or if you dismiss the spell as an action.",
		"entries": [
			"You touch a willing creature who isn't wearing armor, and a protective magical force surrounds it until the spell ends. The target's base AC becomes 13 + its Dexterity modifier. The spell ends if the target dons armor or if you dismiss the spell as an action."
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
	"Magic Missile": {
		"name": "Magic Missile",
		"level": 1,
		"school": "Evocation",
		"castingTime": {
			"type": "Action"
		},
		"range": {
			"type": "point",
			"distance": {
				"type": "feet",
				"amount": 120
			}
		},
		"components": {
			"verbal": true,
			"somatic": true
		},
		"duration": [
			{
				"type": "instant"
			}
		],
		"description": "You create three glowing darts of magical force. Each dart hits a creature of your choice that you can see within range. A dart deals 1d4 + 1 force damage to its target. The darts all strike simultaneously, and you can direct them to hit one creature or several.\n\nAt Higher Levels.\nWhen you cast this spell using a spell slot of 2nd level or higher, the spell creates one more dart for each slot level above 1st.",
		"damage": {
			"diceCount": 1,
			"diceValue": 4,
			"type": "force"
		},
		"entries": [
			"You create three glowing darts of magical force. Each dart hits a creature of your choice that you can see within range. A dart deals {@damage 1d4 + 1} force damage to its target. The darts all strike simultaneously, and you can direct them to hit one creature or several."
		],
		"entriesHigherLevel": [
			{
				"type": "entries",
				"name": "At Higher Levels",
				"entries": [
					"When you cast this spell using a spell slot of 2nd level or higher, the spell creates one more dart for each slot level above 1st."
				]
			}
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
	"Ray of Sickness": {
		"name": "Ray of Sickness",
		"level": 1,
		"school": "Necromancy",
		"castingTime": {
			"type": "Action"
		},
		"range": {
			"type": "point",
			"distance": {
				"type": "feet",
				"amount": 60
			}
		},
		"components": {
			"verbal": true,
			"somatic": true
		},
		"duration": [
			{
				"type": "instant"
			}
		],
		"description": "A ray of sickening greenish energy lashes out toward a creature within range. Make a ranged spell attack against the target. On a hit, the target takes 2d8 poison damage and must make a Constitution saving throw. On a failed save, it is also poisoned until the end of your next turn.\n\nAt Higher Levels.\nWhen you cast this spell using a spell slot of 2nd level or higher, the damage increases by 2d8 for each slot level above 1st.",
		"damage": {
			"diceCount": 2,
			"diceValue": 8,
			"type": "poison"
		},
		"saveAbility": "constitution",
		"isAttackRoll": "ranged",
		"entries": [
			"A ray of sickening greenish energy lashes out toward a creature within range. Make a ranged spell attack against the target. On a hit, the target takes {@damage 2d8} poison damage and must make a Constitution saving throw. On a failed save, it is also {@condition poisoned} until the end of your next turn."
		],
		"entriesHigherLevel": [
			{
				"type": "entries",
				"name": "At Higher Levels",
				"entries": [
					"When you cast this spell using a spell slot of 2nd level or higher, the damage increases by {@scaledamage 2d8|1-9|1d8} for each slot level above 1st."
				]
			}
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
	"Shield": {
		"name": "Shield",
		"level": 1,
		"school": "Abjuration",
		"castingTime": {
			"type": "Reaction"
		},
		"range": {
			"type": "point",
			"distance": {
				"type": "self"
			}
		},
		"components": {
			"verbal": true,
			"somatic": true
		},
		"duration": [
			{
				"type": "timed",
				"duration": {
					"type": "round",
					"amount": 1
				}
			}
		],
		"description": "An invisible barrier of magical force appears and protects you. Until the start of your next turn, you have a +5 bonus to AC, including against the triggering attack, and you take no damage from magic missile.",
		"entries": [
			"An invisible barrier of magical force appears and protects you. Until the start of your next turn, you have a +5 bonus to AC, including against the triggering attack, and you take no damage from {@spell magic missile}."
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
	"Silent Image": {
		"name": "Silent Image",
		"level": 1,
		"school": "Illusion",
		"castingTime": {
			"type": "Action"
		},
		"range": {
			"type": "point",
			"distance": {
				"type": "feet",
				"amount": 60
			}
		},
		"components": {
			"verbal": true,
			"somatic": true,
			"material": "a bit of fleece"
		},
		"duration": [
			{
				"type": "timed",
				"duration": {
					"type": "minute",
					"amount": 10
				},
				"concentration": true
			}
		],
		"description": "You create the image of an object, a creature, or some other visible phenomenon that is no larger than a 15-foot cube. The image appears at a spot within range and lasts for the duration. The image is purely visual; it isn't accompanied by sound, smell, or other sensory effects.\n\nYou can use your action to cause the image to move to any spot within range. As the image changes location, you can alter its appearance so that its movements appear natural for the image. For example, if you create an image of a creature and move it, you can alter the image so that it appears to be walking.\n\nPhysical interaction with the image reveals it to be an illusion, because things can pass through it. A creature that uses its action to examine the image can determine that it is an illusion with a successful Intelligence (Investigation) check against your spell save DC. If a creature discerns the illusion for what it is, the creature can see through the image.",
		"entries": [
			"You create the image of an object, a creature, or some other visible phenomenon that is no larger than a 15-foot cube. The image appears at a spot within range and lasts for the duration. The image is purely visual; it isn't accompanied by sound, smell, or other sensory effects.",
			"You can use your action to cause the image to move to any spot within range. As the image changes location, you can alter its appearance so that its movements appear natural for the image. For example, if you create an image of a creature and move it, you can alter the image so that it appears to be walking.",
			"Physical interaction with the image reveals it to be an illusion, because things can pass through it. A creature that uses its action to examine the image can determine that it is an illusion with a successful Intelligence ({@skill Investigation}) check against your spell save DC. If a creature discerns the illusion for what it is, the creature can see through the image."
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
	"Sleep": {
		"name": "Sleep",
		"level": 1,
		"school": "Enchantment",
		"castingTime": {
			"type": "Action"
		},
		"range": {
			"type": "point",
			"distance": {
				"type": "feet",
				"amount": 90
			}
		},
		"components": {
			"verbal": true,
			"somatic": true,
			"material": "a pinch of fine sand, rose petals, or a cricket"
		},
		"duration": [
			{
				"type": "timed",
				"duration": {
					"type": "minute",
					"amount": 1
				}
			}
		],
		"description": "This spell sends creatures into a magical slumber. Roll 5d8; the total is how many hit points of creatures this spell can affect. Creatures within 20 feet of a point you choose within range are affected in ascending order of their current hit points (ignoring unconscious creatures).\n\nStarting with the creature that has the lowest current hit points, each creature affected by this spell falls unconscious until the spell ends, the sleeper takes damage, or someone uses an action to shake or slap the sleeper awake. Subtract each creature's hit points from the total before moving on to the creature with the next lowest hit points. A creature's hit points must be equal to or less than the remaining total for that creature to be affected.\n\nUndead and creatures immune to being charmed aren't affected by this spell.\n\nAt Higher Levels.\nWhen you cast this spell using a spell slot of 2nd level or higher, roll an additional 5d8 for each slot level above 1st.",
		"entries": [
			"This spell sends creatures into a magical slumber. Roll {@dice 5d8}; the total is how many hit points of creatures this spell can affect. Creatures within 20 feet of a point you choose within range are affected in ascending order of their current hit points (ignoring {@condition unconscious} creatures).",
			"Starting with the creature that has the lowest current hit points, each creature affected by this spell falls {@condition unconscious} until the spell ends, the sleeper takes damage, or someone uses an action to shake or slap the sleeper awake. Subtract each creature's hit points from the total before moving on to the creature with the next lowest hit points. A creature's hit points must be equal to or less than the remaining total for that creature to be affected.",
			"Undead and creatures immune to being {@condition charmed} aren't affected by this spell."
		],
		"entriesHigherLevel": [
			{
				"type": "entries",
				"name": "At Higher Levels",
				"entries": [
					"When you cast this spell using a spell slot of 2nd level or higher, roll an additional {@scaledice 5d8|1-9|2d8} for each slot level above 1st."
				]
			}
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
	"Thunderwave": {
		"name": "Thunderwave",
		"level": 1,
		"school": "Evocation",
		"castingTime": {
			"type": "Action"
		},
		"range": {
			"type": "cube",
			"distance": {
				"type": "feet",
				"amount": 15
			}
		},
		"components": {
			"verbal": true,
			"somatic": true
		},
		"duration": [
			{
				"type": "instant"
			}
		],
		"description": "A wave of thunderous force sweeps out from you. Each creature in a 15-foot cube originating from you must make a Constitution saving throw. On a failed save, a creature takes 2d8 thunder damage and is pushed 10 feet away from you. On a successful save, the creature takes half as much damage and isn't pushed.\n\nIn addition, unsecured objects that are completely within the area of effect are automatically pushed 10 feet away from you by the spell's effect, and the spell emits a thunderous boom audible out to 300 feet.\n\nAt Higher Levels.\nWhen you cast this spell using a spell slot of 2nd level or higher, the damage increases by 2d8 for each slot level above 1st.",
		"damage": {
			"diceCount": 2,
			"diceValue": 8,
			"type": "thunder"
		},
		"saveAbility": "constitution",
		"entries": [
			"A wave of thunderous force sweeps out from you. Each creature in a 15-foot cube originating from you must make a Constitution saving throw. On a failed save, a creature takes {@damage 2d8} thunder damage and is pushed 10 feet away from you. On a successful save, the creature takes half as much damage and isn't pushed.",
			"In addition, unsecured objects that are completely within the area of effect are automatically pushed 10 feet away from you by the spell's effect, and the spell emits a thunderous boom audible out to 300 feet."
		],
		"entriesHigherLevel": [
			{
				"type": "entries",
				"name": "At Higher Levels",
				"entries": [
					"When you cast this spell using a spell slot of 2nd level or higher, the damage increases by {@scaledamage 2d8|1-9|1d8} for each slot level above 1st."
				]
			}
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
	"Witch Bolt": {
		"name": "Witch Bolt",
		"level": 1,
		"school": "Evocation",
		"castingTime": {
			"type": "Action"
		},
		"range": {
			"type": "point",
			"distance": {
				"type": "feet",
				"amount": 30
			}
		},
		"components": {
			"verbal": true,
			"somatic": true,
			"material": "a twig from a tree that has been struck by lightning"
		},
		"duration": [
			{
				"type": "timed",
				"duration": {
					"type": "minute",
					"amount": 1
				},
				"concentration": true
			}
		],
		"description": "A beam of crackling, blue energy lances out toward a creature within range, forming a sustained arc of lightning between you and the target. Make a ranged spell attack against that creature. On a hit, the target takes 1d12 lightning damage, and on each of your turns for the duration, you can use your action to deal 1d12 lightning damage to the target automatically. The spell ends if you use your action to do anything else. The spell also ends if the target is ever outside the spell's range or if it has Cover from you.\n\nAt Higher Levels.\nWhen you cast this spell using a spell slot of 2nd level or higher, the initial damage increases by 1d12 for each slot level above 1st.",
		"damage": {
			"diceCount": 1,
			"diceValue": 12,
			"type": "lightning"
		},
		"isAttackRoll": "ranged",
		"entries": [
			"A beam of crackling, blue energy lances out toward a creature within range, forming a sustained arc of lightning between you and the target. Make a ranged spell attack against that creature. On a hit, the target takes {@damage 1d12} lightning damage, and on each of your turns for the duration, you can use your action to deal {@damage 1d12} lightning damage to the target automatically. The spell ends if you use your action to do anything else. The spell also ends if the target is ever outside the spell's range or if it has {@quickref Cover||3||total cover} from you."
		],
		"entriesHigherLevel": [
			{
				"type": "entries",
				"name": "At Higher Levels",
				"entries": [
					"When you cast this spell using a spell slot of 2nd level or higher, the initial damage increases by {@scaledamage 1d12|1-9|1d12} for each slot level above 1st."
				]
			}
		],
		"classes": [
			"Sorcerer"
		],
		"sources": [
			"PHB"
		]
	},
};
