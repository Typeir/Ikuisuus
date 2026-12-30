/**
 * @fileoverview Names of the abilities, in full and short.
 *
 * @module scripts/metadata/abilities
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

/** Ability in full to its short name. */
export const ABILITY_MAP: Readonly<Record<string, string>> = {
  strength: 'str',
  dexterity: 'dex',
  constitution: 'con',
  wisdom: 'wis',
  charisma: 'cha',
};

/** Short name of an ability to its full name. */
const ABILITY_NAMES: Readonly<Record<string, string>> = {
  str: 'Strength',
  dex: 'Dexterity',
  con: 'Constitution',
  wis: 'Wisdom',
  cha: 'Charisma',
};

/**
 * Resolves an ability written in full or short to its name.
 *
 * @param {string} token - Ability as written, in any case
 * @returns {string | undefined} Capitalised name, or undefined for any other word
 */
export function abilityName(token: string): string | undefined {
  return ABILITY_NAMES[abilityKey(token) ?? ''];
}

/**
 * Resolves an ability written in full or short to its short name.
 *
 * @param {string} token - Ability as written, in any case
 * @returns {string | undefined} Short name in lower case, or undefined for any other word
 */
export function abilityKey(token: string): string | undefined {
  const key = token.toLowerCase();
  return key in ABILITY_NAMES ? key : ABILITY_MAP[key];
}
