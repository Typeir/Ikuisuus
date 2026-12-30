/**
 * @fileoverview Vocation content parsers.
 * @description Parses core traits and the feature progression table out of
 * `main.mdx` vocation sources.
 *
 * @module scripts/metadata/vocationParsers
 * @version 1.0.0
 * @author Typeir
 * @since 2026-09-07
 */

import { stripInlineMarkdown } from '@/lib/utils/stripInlineMarkdown';
import type { GoldenSlot } from './golden/types';
import { LIST, TEXT } from './parsingPatterns';
import { FEATURE } from './vocationPatterns';

/**
 * Extracts the hit die's face count from a traits value.
 *
 * @param {string} value - Raw hit die text (e.g. "d12 per Berserker level")
 * @returns {number} Face count (e.g. 12), or 0 when the traits declare none
 */
function parseHitDie(value: string): number {
  const match = value.match(FEATURE.hitDie);
  if (!match) return 0;
  const faces = Number.parseInt(match[1], 10);
  return Number.isFinite(faces) && faces > 0 ? faces : 0;
}

/**
 * Parses saving throw proficiencies from the Core Traits table.
 *
 * @param {string} value - Raw saving throw text (e.g. "Strength and Constitution")
 * @returns {string[]} Array of abilities
 */
function parseSavingThrows(value: string): string[] {
  return value
    .replace(TEXT.boldStrip, '')
    .split(LIST.andSplit)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Maps spelled-out numbers used in "Pick two"/"Choose three" phrasing to digits. */
const WORD_NUMBERS: Record<string, number> = {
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

/**
 * Extracts the number of picks from a "Choose N" / "Pick N" / "Choose any N"
 * phrase
 *
 * @param {string} text - Clean skill text (markdown already stripped)
 * @returns {number} Number of base skill picks
 */
function parseChoiceCount(text: string): number {
  const match = text.match(FEATURE.skillCount);
  if (!match) return 2;
  const token = match[1].toLowerCase();
  return WORD_NUMBERS[token] ?? parseInt(token, 10) ?? 2;
}

/**
 * Parses skill proficiencies into count and choices.
 *
 * @param {string} value - Raw skill text (e.g. "Choose 2
 * @returns {{ count: number; choices: string[] }}
 */
function parseSkillProficiencies(value: string): {
  count: number;
  choices: string[];
} {
  const cleaned = stripInlineMarkdown(value);
  const count = parseChoiceCount(cleaned);
  if (!cleaned.includes(':')) return { count, choices: [] };

  const afterColon = cleaned.split(':')[1];
  const choices = afterColon
    .split(LIST.orSplit)
    .map((s) => s.replace(LIST.orPrefix, '').trim())
    .filter(Boolean);

  return { count, choices };
}

/**
 * Splits a proficiency line into individual items.
 *
 * @param {string} value - Raw proficiency text (e.g. "Simple and Martial weapons")
 * @returns {string[]} Array of proficiency items
 */
function parseProficiencies(value: string): string[] {
  const cleaned = stripInlineMarkdown(value).trim();
  if (!cleaned || cleaned.toLowerCase() === 'none') return [];
  return cleaned
    .split(LIST.andOrSplit)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Extracts fixed trade display names from a raw "Trade Proficiencies" cell.
 *
 * @param {string} value - Raw Trade Proficiencies cell (markdown links intact)
 * @returns {string[]} Deduped fixed-trade display names
 */
function parseFixedTrades(value: string): string[] {
  if (!value) return [];
  const withoutQualifiers = value.replace(
    /\((?:[^()]|\([^()]*\))*?(?:\bany\b|\bchoose\b|\bor\b)(?:[^()]|\([^()]*\))*\)/gi,
    ' ',
  );
  const out: string[] = [];
  const linkRe = /\[([^\]]+)\]\(([^)]*)\)/g;
  let match: RegExpExecArray | null;
  while ((match = linkRe.exec(withoutQualifiers)) !== null) {
    if (/\/tools\/[a-z0-9-]+/i.test(match[2])) {
      out.push(stripInlineMarkdown(match[1]).trim());
    }
  }
  return [...new Set(out)];
}

/**
 * Core traits of a vocation.
 *
 * @property {string[]} primaryAbility - Primary attributes
 * @property {number} hitDie - Faces of the hit die
 * @property {string[]} savingThrows - Attributes the vocation saves with
 * @property {string[]} armorProficiencies - Armor
 * @property {string[]} weaponProficiencies - Weapons
 * @property {string[]} toolProficiencies - Trades every member has
 * @property {{ count: number; choices: string[] }} skillProficiencies - Skills to choose from
 */
export interface CoreTraits {
  primaryAbility: string[];
  hitDie: number;
  savingThrows: string[];
  armorProficiencies: string[];
  weaponProficiencies: string[];
  toolProficiencies: string[];
  skillProficiencies: { count: number; choices: string[] };
}

/**
 * Reads the core traits off the slots of a vocation.
 *
 * @param {Record<string, GoldenSlot>} slots - Slots of the vocation
 * @returns {CoreTraits} Traits
 */
export function readCoreTraits(slots: Record<string, GoldenSlot>): CoreTraits {
  const text = (name: string): string => slots[name]?.text ?? '';
  return {
    primaryAbility: parseProficiencies(text('primaryAbility')),
    hitDie: parseHitDie(text('hitDie')),
    savingThrows: parseSavingThrows(text('saves')),
    armorProficiencies: parseProficiencies(text('armor')),
    weaponProficiencies: parseProficiencies(text('weapons')),
    toolProficiencies: parseFixedTrades(text('trades')),
    skillProficiencies: parseSkillProficiencies(text('skills')),
  };
}

export {
  parseFixedTrades,
  parseHitDie,
  parseProficiencies,
  parseSavingThrows,
  parseSkillProficiencies,
};
