/**
 * Generated from src/private-assets/sources/items-base.json (PHB base items).
 * Do not edit by hand; regenerate with:
 *   npx tsx --tsconfig tsconfig.json src/private-assets/scripts/convertItems.ts
 */
import type { Armor, Consumable, Item, Shield, Tool, Weapon } from "@/types/item";
import type { WeaponProperties } from "@/types/weapon";

export type CatalogItem = Item | Weapon | Armor | Shield | Consumable | Tool;

export const PHB_BASE_ITEMS: Record<string, CatalogItem> = {
	"Alchemist's Supplies": {
		"name": "Alchemist's Supplies",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 8,
		"value": 50,
		"toolType": "artisan's tools",
		"artisanTool": true
	},
	"Arrow": {
		"name": "Arrow",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 0.05,
		"value": 0.05,
		"effect": "Ammunition",
		"uses": 1,
		"maxUses": 1,
		"consumableType": "ammunition"
	},
	"Arrows (20)": {
		"name": "Arrows (20)",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 20,
		"equipped": false,
		"weight": 1,
		"value": 1,
		"effect": "Ammunition",
		"uses": 20,
		"maxUses": 20,
		"consumableType": "ammunition"
	},
	"Bagpipes": {
		"name": "Bagpipes",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 6,
		"value": 30,
		"toolType": "musical instrument",
		"musicalInstrument": true
	},
	"Battleaxe": {
		"name": "Battleaxe",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 4,
		"value": 10,
		"damage": {
			"diceCount": 1,
			"diceValue": 8,
			"type": "slashing"
		},
		"attackType": "melee",
		"weaponType": "battleaxe",
		"category": "martial",
		"properties": new Set<WeaponProperties>(["Versatile"]),
		"versatileDamage": {
			"diceCount": 1,
			"diceValue": 10
		}
	},
	"Blowgun": {
		"name": "Blowgun",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 1,
		"value": 10,
		"damage": {
			"diceCount": 1,
			"diceValue": 1,
			"type": "piercing"
		},
		"attackType": "ranged",
		"weaponType": "blowgun",
		"category": "martial",
		"properties": new Set<WeaponProperties>(["Ammunition", "Loading", "Range"]),
		"range": {
			"normal": 25,
			"long": 100
		}
	},
	"Blowgun Needle": {
		"name": "Blowgun Needle",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 0.02,
		"value": 0.02,
		"effect": "Ammunition",
		"uses": 1,
		"maxUses": 1,
		"consumableType": "ammunition"
	},
	"Blowgun Needles (50)": {
		"name": "Blowgun Needles (50)",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 50,
		"equipped": false,
		"weight": 1,
		"value": 1,
		"effect": "Ammunition",
		"uses": 50,
		"maxUses": 50,
		"consumableType": "ammunition"
	},
	"Breastplate": {
		"name": "Breastplate",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 20,
		"value": 400,
		"description": [
			"This armor consists of a fitted metal chest piece worn with supple leather. Although it leaves the legs and arms relatively unprotected, this armor provides good protection for the wearer's vital organs while leaving the wearer relatively unencumbered."
		],
		"armorClass": 14,
		"type": "medium",
		"maxDexBonus": 2
	},
	"Brewer's Supplies": {
		"name": "Brewer's Supplies",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 9,
		"value": 20,
		"toolType": "artisan's tools",
		"artisanTool": true
	},
	"Calligrapher's Supplies": {
		"name": "Calligrapher's Supplies",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 5,
		"value": 10,
		"toolType": "artisan's tools",
		"artisanTool": true
	},
	"Carpenter's Tools": {
		"name": "Carpenter's Tools",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 6,
		"value": 8,
		"toolType": "artisan's tools",
		"artisanTool": true
	},
	"Cartographer's Tools": {
		"name": "Cartographer's Tools",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 6,
		"value": 15,
		"toolType": "artisan's tools",
		"artisanTool": true
	},
	"Chain Mail": {
		"name": "Chain Mail",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 55,
		"value": 75,
		"description": [
			"Made of interlocking metal rings, chain mail includes a layer of quilted fabric worn underneath the mail to prevent chafing and to cushion the impact of blows. The suit includes gauntlets."
		],
		"armorClass": 16,
		"type": "heavy",
		"stealthDisadvantage": true,
		"strengthRequirement": 13,
		"maxDexBonus": 0
	},
	"Chain Shirt": {
		"name": "Chain Shirt",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 20,
		"value": 50,
		"description": [
			"Made of interlocking metal rings, a chain shirt is worn between layers of clothing or leather. This armor offers modest protection to the wearer's upper body and allows the sound of the rings rubbing against one another to be muffled by outer layers."
		],
		"armorClass": 13,
		"type": "medium",
		"maxDexBonus": 2
	},
	"Club": {
		"name": "Club",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 2,
		"value": 0.1,
		"damage": {
			"diceCount": 1,
			"diceValue": 4,
			"type": "bludgeoning"
		},
		"attackType": "melee",
		"weaponType": "club",
		"category": "simple",
		"properties": new Set<WeaponProperties>(["Light"])
	},
	"Cobbler's Tools": {
		"name": "Cobbler's Tools",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 5,
		"value": 5,
		"toolType": "artisan's tools",
		"artisanTool": true
	},
	"Cook's Utensils": {
		"name": "Cook's Utensils",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 8,
		"value": 1,
		"toolType": "artisan's tools",
		"artisanTool": true
	},
	"Crossbow Bolt": {
		"name": "Crossbow Bolt",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 0.075,
		"value": 0.05,
		"effect": "Ammunition",
		"uses": 1,
		"maxUses": 1,
		"consumableType": "ammunition"
	},
	"Crossbow Bolts (20)": {
		"name": "Crossbow Bolts (20)",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 20,
		"equipped": false,
		"weight": 1.5,
		"value": 1,
		"effect": "Ammunition",
		"uses": 20,
		"maxUses": 20,
		"consumableType": "ammunition"
	},
	"Crystal": {
		"name": "Crystal",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 1,
		"value": 10,
		"tags": [
			"Spellcasting Focus"
		]
	},
	"Dagger": {
		"name": "Dagger",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 1,
		"value": 2,
		"damage": {
			"diceCount": 1,
			"diceValue": 4,
			"type": "piercing"
		},
		"attackType": "melee",
		"weaponType": "dagger",
		"category": "simple",
		"properties": new Set<WeaponProperties>(["Finesse", "Light", "Thrown", "Range"]),
		"range": {
			"normal": 20,
			"long": 60
		}
	},
	"Dart": {
		"name": "Dart",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 0.25,
		"value": 0.05,
		"damage": {
			"diceCount": 1,
			"diceValue": 4,
			"type": "piercing"
		},
		"attackType": "ranged",
		"weaponType": "dart",
		"category": "simple",
		"properties": new Set<WeaponProperties>(["Finesse", "Thrown", "Range"]),
		"range": {
			"normal": 20,
			"long": 60
		}
	},
	"Drum": {
		"name": "Drum",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 3,
		"value": 6,
		"toolType": "musical instrument",
		"musicalInstrument": true
	},
	"Dulcimer": {
		"name": "Dulcimer",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 10,
		"value": 25,
		"toolType": "musical instrument",
		"musicalInstrument": true
	},
	"Flail": {
		"name": "Flail",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 2,
		"value": 10,
		"damage": {
			"diceCount": 1,
			"diceValue": 8,
			"type": "bludgeoning"
		},
		"attackType": "melee",
		"weaponType": "flail",
		"category": "martial",
		"properties": new Set<WeaponProperties>([])
	},
	"Flute": {
		"name": "Flute",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 1,
		"value": 2,
		"toolType": "musical instrument",
		"musicalInstrument": true
	},
	"Glaive": {
		"name": "Glaive",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 6,
		"value": 20,
		"damage": {
			"diceCount": 1,
			"diceValue": 10,
			"type": "slashing"
		},
		"attackType": "melee",
		"weaponType": "glaive",
		"category": "martial",
		"properties": new Set<WeaponProperties>(["Heavy", "Reach", "TwoHanded"])
	},
	"Glassblower's Tools": {
		"name": "Glassblower's Tools",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 5,
		"value": 30,
		"toolType": "artisan's tools",
		"artisanTool": true
	},
	"Greataxe": {
		"name": "Greataxe",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 7,
		"value": 30,
		"damage": {
			"diceCount": 1,
			"diceValue": 12,
			"type": "slashing"
		},
		"attackType": "melee",
		"weaponType": "greataxe",
		"category": "martial",
		"properties": new Set<WeaponProperties>(["Heavy", "TwoHanded"])
	},
	"Greatclub": {
		"name": "Greatclub",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 10,
		"value": 0.2,
		"damage": {
			"diceCount": 1,
			"diceValue": 8,
			"type": "bludgeoning"
		},
		"attackType": "melee",
		"weaponType": "greatclub",
		"category": "simple",
		"properties": new Set<WeaponProperties>(["TwoHanded"])
	},
	"Greatsword": {
		"name": "Greatsword",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 6,
		"value": 50,
		"damage": {
			"diceCount": 2,
			"diceValue": 6,
			"type": "slashing"
		},
		"attackType": "melee",
		"weaponType": "greatsword",
		"category": "martial",
		"properties": new Set<WeaponProperties>(["Heavy", "TwoHanded"])
	},
	"Halberd": {
		"name": "Halberd",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 6,
		"value": 20,
		"damage": {
			"diceCount": 1,
			"diceValue": 10,
			"type": "slashing"
		},
		"attackType": "melee",
		"weaponType": "halberd",
		"category": "martial",
		"properties": new Set<WeaponProperties>(["Heavy", "Reach", "TwoHanded"])
	},
	"Half Plate Armor": {
		"name": "Half Plate Armor",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 40,
		"value": 750,
		"description": [
			"Half plate consists of shaped metal plates that cover most of the wearer's body. It does not include leg protection beyond simple greaves that are attached with leather straps."
		],
		"armorClass": 15,
		"type": "medium",
		"stealthDisadvantage": true,
		"maxDexBonus": 2
	},
	"Hand Crossbow": {
		"name": "Hand Crossbow",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 3,
		"value": 75,
		"damage": {
			"diceCount": 1,
			"diceValue": 6,
			"type": "piercing"
		},
		"attackType": "ranged",
		"weaponType": "crossbow, hand",
		"category": "martial",
		"properties": new Set<WeaponProperties>(["Ammunition", "Light", "Loading", "Range"]),
		"range": {
			"normal": 30,
			"long": 120
		}
	},
	"Handaxe": {
		"name": "Handaxe",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 2,
		"value": 5,
		"damage": {
			"diceCount": 1,
			"diceValue": 6,
			"type": "slashing"
		},
		"attackType": "melee",
		"weaponType": "handaxe",
		"category": "simple",
		"properties": new Set<WeaponProperties>(["Light", "Thrown", "Range"]),
		"range": {
			"normal": 20,
			"long": 60
		}
	},
	"Heavy Crossbow": {
		"name": "Heavy Crossbow",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 18,
		"value": 50,
		"damage": {
			"diceCount": 1,
			"diceValue": 10,
			"type": "piercing"
		},
		"attackType": "ranged",
		"weaponType": "crossbow, heavy",
		"category": "martial",
		"properties": new Set<WeaponProperties>(["Ammunition", "Heavy", "Loading", "TwoHanded", "Range"]),
		"range": {
			"normal": 100,
			"long": 400
		}
	},
	"Hide Armor": {
		"name": "Hide Armor",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 12,
		"value": 10,
		"description": [
			"This crude armor consists of thick furs and pelts. It is commonly worn by barbarian tribes, evil humanoids, and other folk who lack access to the tools and materials needed to create better armor."
		],
		"armorClass": 12,
		"type": "medium",
		"maxDexBonus": 2
	},
	"Horn": {
		"name": "Horn",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 2,
		"value": 3,
		"toolType": "musical instrument",
		"musicalInstrument": true
	},
	"Javelin": {
		"name": "Javelin",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 2,
		"value": 0.5,
		"damage": {
			"diceCount": 1,
			"diceValue": 6,
			"type": "piercing"
		},
		"attackType": "melee",
		"weaponType": "javelin",
		"category": "simple",
		"properties": new Set<WeaponProperties>(["Thrown", "Range"]),
		"range": {
			"normal": 30,
			"long": 120
		}
	},
	"Jeweler's Tools": {
		"name": "Jeweler's Tools",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 2,
		"value": 25,
		"toolType": "artisan's tools",
		"artisanTool": true
	},
	"Lance": {
		"name": "Lance",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 6,
		"value": 10,
		"description": [
			"You have disadvantage when you use a lance to attack a target within 5 feet of you. Also, a lance requires two hands to wield when you aren't mounted."
		],
		"damage": {
			"diceCount": 1,
			"diceValue": 12,
			"type": "piercing"
		},
		"attackType": "melee",
		"weaponType": "lance",
		"category": "martial",
		"properties": new Set<WeaponProperties>(["Reach", "Special Weapon"])
	},
	"Leather Armor": {
		"name": "Leather Armor",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 10,
		"value": 10,
		"description": [
			"The breastplate and shoulder protectors of this armor are made of leather that has been stiffened by being boiled in oil. The rest of the armor is made of softer and more flexible materials."
		],
		"armorClass": 11,
		"type": "light"
	},
	"Leatherworker's Tools": {
		"name": "Leatherworker's Tools",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 5,
		"value": 5,
		"toolType": "artisan's tools",
		"artisanTool": true
	},
	"Light Crossbow": {
		"name": "Light Crossbow",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 5,
		"value": 25,
		"damage": {
			"diceCount": 1,
			"diceValue": 8,
			"type": "piercing"
		},
		"attackType": "ranged",
		"weaponType": "crossbow, light",
		"category": "simple",
		"properties": new Set<WeaponProperties>(["Ammunition", "Loading", "TwoHanded", "Range"]),
		"range": {
			"normal": 80,
			"long": 320
		}
	},
	"Light Hammer": {
		"name": "Light Hammer",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 2,
		"value": 2,
		"damage": {
			"diceCount": 1,
			"diceValue": 4,
			"type": "bludgeoning"
		},
		"attackType": "melee",
		"weaponType": "light hammer",
		"category": "simple",
		"properties": new Set<WeaponProperties>(["Light", "Thrown", "Range"]),
		"range": {
			"normal": 20,
			"long": 60
		}
	},
	"Longbow": {
		"name": "Longbow",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 2,
		"value": 50,
		"damage": {
			"diceCount": 1,
			"diceValue": 8,
			"type": "piercing"
		},
		"attackType": "ranged",
		"weaponType": "longbow",
		"category": "martial",
		"properties": new Set<WeaponProperties>(["Ammunition", "Heavy", "TwoHanded", "Range"]),
		"range": {
			"normal": 150,
			"long": 600
		}
	},
	"Longsword": {
		"name": "Longsword",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 3,
		"value": 15,
		"damage": {
			"diceCount": 1,
			"diceValue": 8,
			"type": "slashing"
		},
		"attackType": "melee",
		"weaponType": "longsword",
		"category": "martial",
		"properties": new Set<WeaponProperties>(["Versatile"]),
		"versatileDamage": {
			"diceCount": 1,
			"diceValue": 10
		}
	},
	"Lute": {
		"name": "Lute",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 2,
		"value": 35,
		"toolType": "musical instrument",
		"musicalInstrument": true
	},
	"Lyre": {
		"name": "Lyre",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 2,
		"value": 30,
		"toolType": "musical instrument",
		"musicalInstrument": true
	},
	"Mace": {
		"name": "Mace",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 4,
		"value": 5,
		"damage": {
			"diceCount": 1,
			"diceValue": 6,
			"type": "bludgeoning"
		},
		"attackType": "melee",
		"weaponType": "mace",
		"category": "simple",
		"properties": new Set<WeaponProperties>([])
	},
	"Mason's Tools": {
		"name": "Mason's Tools",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 8,
		"value": 10,
		"toolType": "artisan's tools",
		"artisanTool": true
	},
	"Maul": {
		"name": "Maul",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 10,
		"value": 10,
		"damage": {
			"diceCount": 2,
			"diceValue": 6,
			"type": "bludgeoning"
		},
		"attackType": "melee",
		"weaponType": "maul",
		"category": "martial",
		"properties": new Set<WeaponProperties>(["Heavy", "TwoHanded"])
	},
	"Morningstar": {
		"name": "Morningstar",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 4,
		"value": 15,
		"damage": {
			"diceCount": 1,
			"diceValue": 8,
			"type": "piercing"
		},
		"attackType": "melee",
		"weaponType": "morningstar",
		"category": "martial",
		"properties": new Set<WeaponProperties>([])
	},
	"Net": {
		"name": "Net",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 3,
		"value": 1,
		"description": [
			"A Large or smaller creature hit by a net is restrained until it is freed. A net has no effect on creatures that are formless, or creatures that are Huge or larger. A creature can use its action to make a 10 Strength check, freeing itself or another creature within its reach on a success. Dealing 5 slashing damage to the net (AC 10) also frees the creature without harming it, ending the effect and destroying the net. When you use an action, bonus action, or reaction to attack with a net, you can make only one attack regardless of the number of attacks you can normally make."
		],
		"damage": {
			"diceCount": 0,
			"diceValue": 0,
			"type": "bludgeoning"
		},
		"attackType": "ranged",
		"weaponType": "net",
		"category": "martial",
		"properties": new Set<WeaponProperties>(["Special Weapon", "Thrown", "Range"]),
		"range": {
			"normal": 5,
			"long": 15
		}
	},
	"Orb": {
		"name": "Orb",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 3,
		"value": 20,
		"tags": [
			"Spellcasting Focus"
		]
	},
	"Padded Armor": {
		"name": "Padded Armor",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 8,
		"value": 5,
		"description": [
			"Padded armor consists of quilted layers of cloth and batting."
		],
		"armorClass": 11,
		"type": "light",
		"stealthDisadvantage": true
	},
	"Painter's Supplies": {
		"name": "Painter's Supplies",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 5,
		"value": 10,
		"toolType": "artisan's tools",
		"artisanTool": true
	},
	"Pan Flute": {
		"name": "Pan Flute",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 2,
		"value": 12,
		"toolType": "musical instrument",
		"musicalInstrument": true
	},
	"Pike": {
		"name": "Pike",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 18,
		"value": 5,
		"damage": {
			"diceCount": 1,
			"diceValue": 10,
			"type": "piercing"
		},
		"attackType": "melee",
		"weaponType": "pike",
		"category": "martial",
		"properties": new Set<WeaponProperties>(["Heavy", "Reach", "TwoHanded"])
	},
	"Plate Armor": {
		"name": "Plate Armor",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 65,
		"value": 1500,
		"description": [
			"Plate consists of shaped, interlocking metal plates to cover the entire body. A suit of plate includes gauntlets, heavy leather boots, a visored helmet, and thick layers of padding underneath the armor. Buckles and straps distribute the weight over the body."
		],
		"armorClass": 18,
		"type": "heavy",
		"stealthDisadvantage": true,
		"strengthRequirement": 15,
		"maxDexBonus": 0
	},
	"Potter's Tools": {
		"name": "Potter's Tools",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 3,
		"value": 10,
		"toolType": "artisan's tools",
		"artisanTool": true
	},
	"Quarterstaff": {
		"name": "Quarterstaff",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 4,
		"value": 0.2,
		"damage": {
			"diceCount": 1,
			"diceValue": 6,
			"type": "bludgeoning"
		},
		"attackType": "melee",
		"weaponType": "quarterstaff",
		"category": "simple",
		"properties": new Set<WeaponProperties>(["Versatile"]),
		"versatileDamage": {
			"diceCount": 1,
			"diceValue": 8
		}
	},
	"Rapier": {
		"name": "Rapier",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 2,
		"value": 25,
		"damage": {
			"diceCount": 1,
			"diceValue": 8,
			"type": "piercing"
		},
		"attackType": "melee",
		"weaponType": "rapier",
		"category": "martial",
		"properties": new Set<WeaponProperties>(["Finesse"])
	},
	"Ring Mail": {
		"name": "Ring Mail",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 40,
		"value": 30,
		"description": [
			"This armor is leather armor with heavy rings sewn into it. The rings help reinforce the armor against blows from swords and axes. Ring mail is inferior to chain mail, and it's usually worn only by those who can't afford better armor."
		],
		"armorClass": 14,
		"type": "heavy",
		"stealthDisadvantage": true,
		"maxDexBonus": 0
	},
	"Rod": {
		"name": "Rod",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 2,
		"value": 10,
		"tags": [
			"Spellcasting Focus"
		]
	},
	"Scale Mail": {
		"name": "Scale Mail",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 45,
		"value": 50,
		"description": [
			"This armor consists of a coat and leggings (and perhaps a separate skirt) of leather covered with overlapping pieces of metal, much like the scales of a fish. The suit includes gauntlets."
		],
		"armorClass": 14,
		"type": "medium",
		"stealthDisadvantage": true,
		"maxDexBonus": 2
	},
	"Scimitar": {
		"name": "Scimitar",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 3,
		"value": 25,
		"damage": {
			"diceCount": 1,
			"diceValue": 6,
			"type": "slashing"
		},
		"attackType": "melee",
		"weaponType": "scimitar",
		"category": "martial",
		"properties": new Set<WeaponProperties>(["Finesse", "Light"])
	},
	"Shawm": {
		"name": "Shawm",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 1,
		"value": 2,
		"toolType": "musical instrument",
		"musicalInstrument": true
	},
	"Shield": {
		"name": "Shield",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 6,
		"value": 10,
		"description": [
			"A shield is made from wood or metal and is carried in one hand. Wielding a shield increases your Armor Class by 2. You can benefit from only one shield at a time."
		],
		"acBonus": 2
	},
	"Shortbow": {
		"name": "Shortbow",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 2,
		"value": 25,
		"damage": {
			"diceCount": 1,
			"diceValue": 6,
			"type": "piercing"
		},
		"attackType": "ranged",
		"weaponType": "shortbow",
		"category": "simple",
		"properties": new Set<WeaponProperties>(["Ammunition", "TwoHanded", "Range"]),
		"range": {
			"normal": 80,
			"long": 320
		}
	},
	"Shortsword": {
		"name": "Shortsword",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 2,
		"value": 10,
		"damage": {
			"diceCount": 1,
			"diceValue": 6,
			"type": "piercing"
		},
		"attackType": "melee",
		"weaponType": "shortsword",
		"category": "martial",
		"properties": new Set<WeaponProperties>(["Finesse", "Light"])
	},
	"Sickle": {
		"name": "Sickle",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 2,
		"value": 1,
		"damage": {
			"diceCount": 1,
			"diceValue": 4,
			"type": "slashing"
		},
		"attackType": "melee",
		"weaponType": "sickle",
		"category": "simple",
		"properties": new Set<WeaponProperties>(["Light"])
	},
	"Sling": {
		"name": "Sling",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"value": 0.1,
		"damage": {
			"diceCount": 1,
			"diceValue": 4,
			"type": "bludgeoning"
		},
		"attackType": "ranged",
		"weaponType": "sling",
		"category": "simple",
		"properties": new Set<WeaponProperties>(["Ammunition", "Range"]),
		"range": {
			"normal": 30,
			"long": 120
		}
	},
	"Sling Bullet": {
		"name": "Sling Bullet",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 0.075,
		"value": 0.002,
		"effect": "Ammunition",
		"uses": 1,
		"maxUses": 1,
		"consumableType": "ammunition"
	},
	"Sling Bullets (20)": {
		"name": "Sling Bullets (20)",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 20,
		"equipped": false,
		"weight": 1.5,
		"value": 0.04,
		"effect": "Ammunition",
		"uses": 20,
		"maxUses": 20,
		"consumableType": "ammunition"
	},
	"Smith's Tools": {
		"name": "Smith's Tools",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 8,
		"value": 20,
		"toolType": "artisan's tools",
		"artisanTool": true
	},
	"Spear": {
		"name": "Spear",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 3,
		"value": 1,
		"damage": {
			"diceCount": 1,
			"diceValue": 6,
			"type": "piercing"
		},
		"attackType": "melee",
		"weaponType": "spear",
		"category": "simple",
		"properties": new Set<WeaponProperties>(["Thrown", "Versatile", "Range"]),
		"versatileDamage": {
			"diceCount": 1,
			"diceValue": 8
		},
		"range": {
			"normal": 20,
			"long": 60
		}
	},
	"Splint Armor": {
		"name": "Splint Armor",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 60,
		"value": 200,
		"description": [
			"This armor is made of narrow vertical strips of metal riveted to a backing of leather that is worn over cloth padding. Flexible chain mail protects the joints."
		],
		"armorClass": 17,
		"type": "heavy",
		"stealthDisadvantage": true,
		"strengthRequirement": 15,
		"maxDexBonus": 0
	},
	"Staff": {
		"name": "Staff",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 4,
		"value": 5,
		"damage": {
			"diceCount": 1,
			"diceValue": 6,
			"type": "bludgeoning"
		},
		"attackType": "melee",
		"weaponType": "quarterstaff",
		"category": "simple",
		"properties": new Set<WeaponProperties>(["Versatile"]),
		"versatileDamage": {
			"diceCount": 1,
			"diceValue": 8
		}
	},
	"Studded Leather Armor": {
		"name": "Studded Leather Armor",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 13,
		"value": 45,
		"description": [
			"Made from tough but flexible leather, studded leather is reinforced with close-set rivets or spikes."
		],
		"armorClass": 12,
		"type": "light"
	},
	"Tinker's Tools": {
		"name": "Tinker's Tools",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 10,
		"value": 50,
		"toolType": "artisan's tools",
		"artisanTool": true
	},
	"Trident": {
		"name": "Trident",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 4,
		"value": 5,
		"damage": {
			"diceCount": 1,
			"diceValue": 6,
			"type": "piercing"
		},
		"attackType": "melee",
		"weaponType": "trident",
		"category": "martial",
		"properties": new Set<WeaponProperties>(["Thrown", "Versatile", "Range"]),
		"versatileDamage": {
			"diceCount": 1,
			"diceValue": 8
		},
		"range": {
			"normal": 20,
			"long": 60
		}
	},
	"Viol": {
		"name": "Viol",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 1,
		"value": 30,
		"toolType": "musical instrument",
		"musicalInstrument": true
	},
	"Wand": {
		"name": "Wand",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 1,
		"value": 10,
		"tags": [
			"Spellcasting Focus"
		]
	},
	"War Pick": {
		"name": "War Pick",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 2,
		"value": 5,
		"damage": {
			"diceCount": 1,
			"diceValue": 8,
			"type": "piercing"
		},
		"attackType": "melee",
		"weaponType": "war pick",
		"category": "martial",
		"properties": new Set<WeaponProperties>([])
	},
	"Warhammer": {
		"name": "Warhammer",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 2,
		"value": 15,
		"damage": {
			"diceCount": 1,
			"diceValue": 8,
			"type": "bludgeoning"
		},
		"attackType": "melee",
		"weaponType": "warhammer",
		"category": "martial",
		"properties": new Set<WeaponProperties>(["Versatile"]),
		"versatileDamage": {
			"diceCount": 1,
			"diceValue": 10
		}
	},
	"Weaver's Tools": {
		"name": "Weaver's Tools",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 5,
		"value": 1,
		"toolType": "artisan's tools",
		"artisanTool": true
	},
	"Whip": {
		"name": "Whip",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 3,
		"value": 2,
		"damage": {
			"diceCount": 1,
			"diceValue": 4,
			"type": "slashing"
		},
		"attackType": "melee",
		"weaponType": "whip",
		"category": "martial",
		"properties": new Set<WeaponProperties>(["Finesse", "Reach"])
	},
	"Woodcarver's Tools": {
		"name": "Woodcarver's Tools",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 5,
		"value": 1,
		"toolType": "artisan's tools",
		"artisanTool": true
	},
	"Wooden Staff": {
		"name": "Wooden Staff",
		"source": [
			"PHB"
		],
		"rarity": "None",
		"quantity": 1,
		"equipped": false,
		"weight": 4,
		"value": 5,
		"damage": {
			"diceCount": 1,
			"diceValue": 6,
			"type": "bludgeoning"
		},
		"attackType": "melee",
		"weaponType": "quarterstaff",
		"category": "simple",
		"properties": new Set<WeaponProperties>(["Versatile"]),
		"versatileDamage": {
			"diceCount": 1,
			"diceValue": 8
		}
	}
};
