/**
 * @fileoverview Vocation spellcasting parsers.
 * @description Detects casting ability and progression, and reads
 * specialization slugs and archetypes.
 *
 * @module scripts/metadata/vocationSpellcasting
 * @version 1.0.0
 * @author Typeir
 * @since 2026-09-07
 */

import { promises as fs } from 'fs';
import path from 'path';
import { abilityName } from './extraction/featurePatterns';
import { CASTING, TABLE } from './vocationPatterns';

/**
 * Filename suffix marking a specialization page.
 */
const SPECIALIZATION_SUFFIX = '.specialization.mdx';

/**
 * Detects the casting ability a text declares.
 *
 * @description Tries a declaration first and an incidental mention last.
 *
 * @param {string} text - Text of the Spellcasting feature, or of the whole page
 * @returns {string | null} Casting ability name or null
 */
function parseSpellcastingAbility(text: string): string | null {
  const abilityPatterns = [
    CASTING.abilityBold,
    CASTING.abilityIs,
    CASTING.abilityReversed,
    CASTING.keyedTo,
    CASTING.accuracySlot,
    CASTING.modifierRef,
  ];

  for (const pattern of abilityPatterns) {
    const match = text.match(pattern);
    const found = match ? abilityName(match[1]) : undefined;
    if (found) return found;
  }

  return null;
}

/**
 * Classifies spellcasting progression based on table headers.
 *
 * @param {string[]} headers - Feature table headers
 * @param {string} raw - Full MDX file content
 * @returns {string | null} Progression type
 */
function classifyProgression(headers: string[], raw: string): string | null {
  if (CASTING.pactMagic.test(raw)) return 'Pact';

  const slotHeaders = headers.filter((h) => TABLE.spellSlotColumn.test(h));
  if (slotHeaders.length === 0) return null;

  const has9th = slotHeaders.some((h) => h.includes('9th'));
  const has5th = slotHeaders.some((h) => h.includes('5th'));

  if (has9th) return 'Full';
  if (has5th) return 'Half';
  return 'Third';
}

/**
 * Reads the specialization slugs a vocation owns.
 *
 * @description The slugs come from the `*.specialization.mdx` files sitting
 * beside the vocation page
 *
 * @param {string} filePath - Absolute path to the vocation's own MDX file
 * @returns {Promise<string[]>} Specialization slugs, alphabetical
 */
async function parseSpecializations(filePath: string): Promise<string[]> {
  try {
    const entries = await fs.readdir(path.dirname(filePath));
    return entries
      .filter((entry) => entry.endsWith(SPECIALIZATION_SUFFIX))
      .map((entry) => entry.slice(0, -SPECIALIZATION_SUFFIX.length))
      .sort();
  } catch {
    return [];
  }
}

/**
 * Determines the archetype from the spellcasting progression.
 *
 * @param {string | null} progression - Spellcasting progression or null
 * @returns {string} Archetype label
 */
function classifyArchetype(progression: string | null): string {
  if (!progression) return 'Martial';
  if (progression === 'Full') return 'Full Caster';
  if (progression === 'Half') return 'Half Caster';
  if (progression === 'Pact') return 'Pact Caster';
  return 'Third Caster';
}

export {
  classifyArchetype,
  classifyProgression,
  parseSpecializations,
  parseSpellcastingAbility,
};
