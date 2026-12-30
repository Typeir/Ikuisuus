/**
 * @fileoverview Patterns of monster prose the rules grammar does not read.
 *
 * @module scripts/metadata/monster/patterns
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

/** Ability names, in full or short. */
const ABILITY =
  '(strength|dexterity|constitution|wisdom|charisma|str|dex|con|wis|cha)';

/**
 * Saves and their difficulty.
 *
 * @property {RegExp} dcFormula - "DC 10 + Prof + CHA mod", or the legacy "DC = ..."
 * @property {RegExp} dcFlat - "DC 16"
 * @property {RegExp} savingThrow - a save the block imposes, in either grammar
 * @property {RegExp} notImposed - lead-in words that make a save a mention
 * @property {RegExp} autoFail - "automatically fails saving throws"
 */
export const SAVES = {
  dcFormula: /DC\s*(?:=\s*|(?=\d+\s*\+))(.+?)(?:\)|,|$)/i,
  dcFlat: /DC\s+(\d+)/i,
  savingThrow: new RegExp(
    `saves?\\s+\\*{0,2}${ABILITY}\\b` +
      `|\\b\\*{0,2}${ABILITY}\\*{0,2}\\s+sav(?:ing\\s+throws?|es?)\\b`,
    'i',
  ),
  notImposed:
    /(?:advantage|disadvantage|immune|immunity|resistance|resistant|proficient|proficiency|bonus|succeeds?|allows?|allowing|automatically\s+fails?|rerolls?|re-rolls?)\b[^.!?]{0,60}$/i,
  autoFail: /automatically\s+(fails?|succeeds?)\s+(?:all\s+)?saving\s+throws?/i,
} as const;

/**
 * Source of a distance, as `[= N stride =]` or in feet.
 */
const MEASURE = String.raw`(?:\[=\s*)?(\d+)[- ]?(?:stride(?:;ADJ)?\s*=\]|foot|feet|ft\.?)`;

/**
 * Builds a case-insensitive pattern around the shared measure fragment.
 *
 * @param {string} source - Regex source, with `{M}` marking the measure slot
 * @returns {RegExp} The compiled pattern
 */
const measurePattern = (source: string): RegExp =>
  new RegExp(source.replace('{M}', MEASURE), 'i');

/**
 * Distances.
 *
 * @property {RegExp} feet - "[= 6 stride =]", "30 ft", "60-foot", "10 feet"
 * @property {RegExp} reach - "reach [= 1 stride =]", "reach 10 ft"
 */
export const DISTANCE = {
  feet: measurePattern(String.raw`{M}`),
  reach: measurePattern(String.raw`reach\s+{M}`),
} as const;

/**
 * Attacks, deeds and phases.
 *
 * @property {RegExp} namedAttack - "ranged attack", naming the kind
 * @property {RegExp} hitLine - the hit and its damage, in either grammar
 * @property {RegExp} multiattack - "multiattack"
 * @property {RegExp} attackSegment - "two claw attacks"
 * @property {RegExp} condition - "while raging", "when transformed"
 * @property {RegExp} deedCost - "(Costs 2 Deeds)" or "(Recharge 6, Costs 2 Deeds)"
 * @property {RegExp} phaseThreshold - "Wounded (75%)"
 * @property {RegExp} phaseSlain - "Slain"
 * @property {RegExp} declareResolve - "**Declare** ..."
 * @property {RegExp} chargeRecharge - "(3 charges, Recharge 5-6)"
 * @property {RegExp} targets - "one target", "two creatures"
 */
export const MONSTER = {
  namedAttack: /\b(melee|ranged)\s+attack\b/i,
  hitLine:
    /(?:_?Hit:?_?|\*\*Hit\*\*:|On a hit,)\s*\*{0,2}(?:(\d+)\s*)?\(?\s*(?:\[%\s*)?(\d+d\d+(?:\s*[+-]\s*\d+)?)\s*([a-z]+)?[^%)]*(?:%\]|\))?\s*\*{0,2}\s*([a-z]+)?/i,
  multiattack: /multiattack/i,
  attackSegment:
    /(one|two|three|four|five|six|seven|eight|nine|ten|\d+)\s+((?:\w+\s+)*\w+)\s+attacks?/i,
  condition: /(?:while|when|if)\s+(.+?)(?:\.|,|$)/i,
  deedCost: /\((?:[^()]*,\s*)?Costs?\s+(\d+)(?:\s+Deeds?)?\)/i,
  phaseThreshold: /(Wounded|Bloodied|Doomed)\s*\((\d+)%/i,
  phaseSlain: /\bSlain\b/i,
  declareResolve: /\*\*(Declare|Resolve).*?\*\*:?/i,
  chargeRecharge: /\((\d+)\s*charges?,?\s*Recharge\s*(\d+)(?:[–\-](\d+))?\)/i,
  targets: /(?:one|two|three|four|all)\s+(?:target|creature|enemy|object)s?/i,
} as const;

/**
 * Numbers of a caster.
 *
 * @property {RegExp} slotCell - Table cell with level + slot count
 * @property {RegExp} dc - "save DC 18"
 * @property {RegExp} attackBonus - "accuracy +9"
 * @property {RegExp} ability - "casting ability is X"
 */
export const SPELLCASTING = {
  slotCell: /(\d+)(?:st|nd|rd|th)\s*(?:level)?\s*\((\d+)(?:\s*slots?)?\)/i,
  dc: /\bsave\s+DC\s*\*{0,2}(\d+)/i,
  attackBonus: /\baccuracy\s*\*{0,2}\+(\d+)/i,
  ability:
    /casting\s+ability\s+is\s+\*{0,2}(\w+)|\*{0,2}(\w+)\*{0,2}\s+is\s+its\s+casting\s+ability/i,
} as const;

/**
 * Details a feature states beside its main effect.
 *
 * @property {RegExp} saveDamage - "takes/taking N (XdY) type damage" or "takes N type damage" (flat)
 * @property {RegExp} rechargeSuffix - "(Recharge N–M)"
 * @property {RegExp} escalation - "each subsequent/consecutive/additional"
 * @property {RegExp} reactionTrigger - "uses her/his/its/their reaction"
 * @property {RegExp} critRange - "critically hits on a roll of N–"
 */
export const ENRICHMENT = {
  saveDamage:
    /tak(?:es?|ing)\s+\*{0,2}(\d+)\s*(?:\(([^)]+)\)\s*\*{0,2}\s*)?(\w+)\s+damage/i,
  rechargeSuffix: /\(Recharge\s+(\d+)(?:[–\-](\d+))?(?:,[^()]*)?\)/i,
  escalation: /each\s+(?:subsequent|consecutive|additional)/i,
  reactionTrigger: /\buses?\s+(?:her|his|its|their)\s+reaction\b/i,
  critRange:
    /\bcritical(?:ly)?\s+(?:hit|strike)s?\s+on\s+(?:a\s+)?(?:roll\s+of\s+)?(\d+)[-–,]/i,
} as const;

/** Whether a text speaks of concentration. */
export const CONCENTRATION = /\bconcentration\b/i;

/** Damage types a hit may name. */
export const DAMAGE_TYPES: ReadonlySet<string> = new Set([
  'chemical',
  'bludgeoning',
  'frost',
  'fire',
  'force',
  'lightning',
  'dark',
  'piercing',
  'poison',
  'psychic',
  'holy',
  'slashing',
  'true',
]);

/** Shapes of an area. */
export const SHAPES = [
  'cone',
  'sphere',
  'line',
  'cube',
  'radius',
  'cylinder',
  'wall',
  'square',
] as const;

/** Number words of a multiattack. */
export const WORD_NUMBERS: Readonly<Record<string, number>> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
};
