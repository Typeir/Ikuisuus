/**
 * @fileoverview Parts a crafted weapon or armour is chosen from, and one choice of them.
 *
 * @module modules/labs-economy/domain/craft/catalogue
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-21
 */

/**
 * Kind of item on the bench.
 *
 * @typedef {'weapon' | 'armour'} CraftKind
 */
export type CraftKind = 'weapon' | 'armour';

/**
 * Grip of a weapon.
 *
 * @property {string} name - Chassis name.
 * @property {string} die - Base die on the ladder.
 * @property {number} lo - Bottom of its Mundane price band in gp.
 * @property {number} hi - Top of its Mundane price band in gp.
 */
export interface CraftChassis {
  name: string;
  die: string;
  lo: number;
  hi: number;
}

/**
 * Way of fighting a weapon is built for.
 *
 * @property {string} name - Art name.
 * @property {string} chassis - Chassis it fits, joined by commas.
 * @property {string} finish - Finish it fixes.
 * @property {string} masteries - Its two masteries.
 * @property {string} blow - Its Masterful Blow.
 * @property {string} attributes - Attributes it opens, joined by commas.
 */
export interface CraftArt {
  name: string;
  chassis: string;
  finish: string;
  masteries: string;
  blow: string;
  attributes: string;
}

/**
 * Attribute a weapon may carry.
 *
 * @property {string} name - Attribute name.
 * @property {number} [steps] - Steps it moves the die.
 * @property {boolean} [bigger] - Whether it makes the weapon the bigger recipe class.
 */
export interface CraftAttribute {
  name: string;
  steps?: number;
  bigger?: boolean;
}

/**
 * Armour or shield pattern.
 *
 * @property {string} name - Pattern name.
 * @property {string} group - Light, medium, heavy or shield.
 * @property {string} stat - Name of the number it gives.
 * @property {number} value - That number at Mundane.
 * @property {number} price - Mundane price in gp.
 * @property {number} materials - Materials of its recipe.
 */
export interface CraftArmour {
  name: string;
  group: string;
  stat: string;
  value: number;
  price: number;
  materials: number;
}

/**
 * Quality rung.
 *
 * @property {string} name - Rung name.
 * @property {number} step - Steps from Mundane.
 * @property {number} [factor] - Share of the Mundane price, for a rung under Mundane.
 * @property {number} [material] - Price of one material of its grade in gp.
 * @property {number} [dc] - Craft DC.
 */
export interface CraftRung {
  name: string;
  step: number;
  factor?: number;
  material?: number;
  dc?: number;
}

/**
 * Granular enchantment, taken one level at a time.
 *
 * @property {string} name - Enchantment name.
 * @property {CraftKind} on - Item kind it goes on.
 * @property {'rung' | 'flat'} grows - Whether a level steps a die or adds one.
 * @property {string} text - Effect, with `{n}` for its size.
 */
export interface CraftEnchant {
  name: string;
  on: CraftKind;
  grows: 'rung' | 'flat';
  text: string;
}

/**
 * Jewel, one whole thing that grows by its quality.
 *
 * @property {string} name - Jewel name.
 * @property {CraftKind} on - Item kind it goes on.
 * @property {string} aspect - Aspect it carries.
 * @property {string} text - Effect, with `{n}` for its quality step and `{die}` for its die.
 */
export interface CraftGem {
  name: string;
  on: CraftKind;
  aspect: string;
  text: string;
}

/**
 * Wealth of one character by level under one income.
 *
 * @property {string} name - Income name.
 * @property {string} colour - Atlas colour name.
 * @property {number[]} values - Wealth in gp from level 1, negative for a debt.
 */
export interface CraftPurse {
  name: string;
  colour: string;
  values: number[];
}

/**
 * Heirloom rarity by shop price.
 *
 * @property {string} name - Rarity name.
 * @property {number} from - Lowest price of its band in gp.
 */
export interface CraftRarity {
  name: string;
  from: number;
}

/**
 * Numbers of the price rules.
 *
 * @property {number} surplus - Factor of skilled work, of an enchantment and of a socket.
 * @property {number} jewel - Price of a jewel in materials of its grade.
 * @property {number[]} counts - Price factor by the number of attributes.
 * @property {string[]} ladder - Dice ladder from its lowest entry.
 */
export interface CraftRules {
  surplus: number;
  jewel: number;
  counts: number[];
  ladder: string[];
}

/**
 * Everything the bench chooses from.
 *
 * @property {CraftChassis[]} chassis - Grips.
 * @property {CraftArt[]} arts - Arts.
 * @property {CraftAttribute[]} attributes - Attributes.
 * @property {CraftArmour[]} armours - Armour and shield patterns.
 * @property {CraftRung[]} rungs - Quality rungs from the lowest.
 * @property {CraftEnchant[]} enchants - Enchantments.
 * @property {CraftGem[]} gems - Jewels.
 * @property {CraftPurse[]} purses - Wealth tracks.
 * @property {CraftRarity[]} rarities - Rarity bands from the cheapest.
 * @property {CraftRules} rules - Numbers of the price rules.
 */
export interface CraftCatalogue {
  chassis: CraftChassis[];
  arts: CraftArt[];
  attributes: CraftAttribute[];
  armours: CraftArmour[];
  rungs: CraftRung[];
  enchants: CraftEnchant[];
  gems: CraftGem[];
  purses: CraftPurse[];
  rarities: CraftRarity[];
  rules: CraftRules;
}

/**
 * One choice of parts.
 *
 * @property {CraftKind} kind - Item kind.
 * @property {string} chassis - Chosen chassis.
 * @property {string} art - Chosen art.
 * @property {string[]} attributes - Chosen attributes.
 * @property {string} armour - Chosen armour pattern.
 * @property {string} rung - Chosen quality rung.
 * @property {Record<string, number>} enchants - Levels by enchantment name.
 * @property {Record<string, number>} gems - Quality step by jewel name.
 */
export interface CraftChoice {
  kind: CraftKind;
  chassis: string;
  art: string;
  attributes: string[];
  armour: string;
  rung: string;
  enchants: Record<string, number>;
  gems: Record<string, number>;
}

/**
 * Splits a list joined by commas.
 *
 * @function listOf
 * @param {string} text - Joined names.
 * @returns {string[]} Trimmed names, none for an empty text.
 */
export function listOf(text: string): string[] {
  return text
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
}

/**
 * Returns the arts that fit a chassis.
 *
 * @function artsOf
 * @param {CraftCatalogue} c - Catalogue.
 * @param {string} chassis - Chassis name.
 * @returns {CraftArt[]} Arts in order.
 */
export function artsOf(c: CraftCatalogue, chassis: string): CraftArt[] {
  return c.arts.filter((art) => listOf(art.chassis).includes(chassis));
}

/**
 * Returns the first choice the bench shows.
 *
 * @function firstChoice
 * @param {CraftCatalogue} c - Catalogue.
 * @returns {CraftChoice} Mundane first chassis, first art and first armour, with nothing added.
 */
export function firstChoice(c: CraftCatalogue): CraftChoice {
  const chassis = c.chassis[0]?.name ?? '';
  return {
    kind: 'weapon',
    chassis,
    art: artsOf(c, chassis)[0]?.name ?? '',
    attributes: [],
    armour: c.armours[0]?.name ?? '',
    rung: c.rungs.find((r) => r.step === 0)?.name ?? '',
    enchants: {},
    gems: {},
  };
}

/**
 * Returns a choice moved to another chassis, with its first art and no attributes.
 *
 * @function withChassis
 * @param {CraftCatalogue} c - Catalogue.
 * @param {CraftChoice} choice - Choice.
 * @param {string} chassis - New chassis.
 * @returns {CraftChoice} New choice.
 */
export function withChassis(
  c: CraftCatalogue,
  choice: CraftChoice,
  chassis: string,
): CraftChoice {
  return {
    ...choice,
    chassis,
    art: artsOf(c, chassis)[0]?.name ?? '',
    attributes: [],
  };
}

/**
 * Returns a choice moved to another kind of item, with no enchantments or jewels.
 *
 * @function withKind
 * @param {CraftChoice} choice - Choice.
 * @param {CraftKind} kind - New kind.
 * @returns {CraftChoice} New choice.
 */
export function withKind(choice: CraftChoice, kind: CraftKind): CraftChoice {
  return { ...choice, kind, enchants: {}, gems: {} };
}

/**
 * Sets the size of one enchantment or jewel.
 *
 * @function withSize
 * @param {CraftChoice} choice - Choice.
 * @param {'enchants' | 'gems'} slot - Which record.
 * @param {string} name - Enchantment or jewel name.
 * @param {number} size - Level or quality step.
 * @returns {CraftChoice} New choice.
 */
export function withSize(
  choice: CraftChoice,
  slot: 'enchants' | 'gems',
  name: string,
  size: number,
): CraftChoice {
  const { [name]: _dropped, ...rest } = choice[slot];
  return { ...choice, [slot]: size > 0 ? { ...rest, [name]: size } : rest };
}
