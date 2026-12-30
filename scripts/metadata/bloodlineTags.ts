/**
 * @fileoverview Derives the tags of a boon or a bloodline feature.
 *
 * @module scripts/metadata/bloodlineTags
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import {
  extractAbilitySaveTags,
  extractConditionTags,
  extractDamageTags,
  extractItemMechanicTags,
  extractMovementTags,
  type SharedData,
} from '.';
import { BOON_MECHANICS, MARKUP, PROFICIENCY } from './bloodlinePatterns';
import type { ProseView } from './golden/views';
import { TEXT, UTILITY } from './parsingPatterns';

/**
 * Removes MDX/markdown markup while preserving semantic words for tag matching.
 *
 * @param {string} text - Raw MDX fragment
 * @returns {string} Normalized text
 */
export function normalizeForTagging(text: string): string {
  return text
    .replace(MARKUP.markdownLink, '$1')
    .replace(TEXT.markdownFormatChars, ' ')
    .replace(TEXT.whitespaceCollapse, ' ')
    .trim();
}

/**
 * Extracts proficiency tags for skills/tools/instruments.
 *
 * @param {string} normalizedText - Normalized boon text
 * @returns {string[]} Derived proficiency tags
 */
function extractProficiencyTags(normalizedText: string): string[] {
  const tags = new Set<string>();
  const lower = normalizedText.toLowerCase();

  const skills = [
    'acrobatics',
    'animal handling',
    'arcana',
    'athletics',
    'deception',
    'history',
    'insight',
    'intimidation',
    'investigation',
    'medicine',
    'nature',
    'perception',
    'performance',
    'persuasion',
    'religion',
    'sleight of hand',
    'stealth',
    'survival',
  ];

  for (const skill of skills) {
    const escaped = skill.replace(UTILITY.regexEscape, '\\$&');
    const skillPattern = new RegExp(
      `\\bproficien(?:cy|t)\\b[\\s\\S]{0,40}\\b${escaped}\\b|\\b${escaped}\\b[\\s\\S]{0,20}\\bproficien(?:cy|t)\\b`,
      'i',
    );
    if (skillPattern.test(lower)) {
      tags.add('proficiency:skill');
      tags.add(`proficiency:${skill.replace(TEXT.whitespaceCollapse, '-')}`);
    }
  }

  for (const entry of PROFICIENCY.tools) {
    if (entry.pattern.test(lower)) {
      tags.add('proficiency:tool');
      tags.add(`proficiency:${entry.tag}`);
    }
  }

  if (PROFICIENCY.instrument.test(lower)) {
    tags.add('proficiency:instrument');
  }

  if (PROFICIENCY.weaponMastery.test(lower)) {
    tags.add('proficiency:weapon');
  }

  return Array.from(tags);
}

/**
 * Extracts explicit boon mechanic tags not covered by shared generic taggers.
 *
 * @param {string} normalizedText - Normalized boon text
 * @param {string} bpLabel - Boon BP label
 * @returns {string[]} Derived mechanic tags
 */
function extractBoonMechanicTags(
  normalizedText: string,
  bpLabel: string,
): string[] {
  const tags = new Set<string>();
  const lower = normalizedText.toLowerCase();

  if (BOON_MECHANICS.variableCost.test(bpLabel)) {
    tags.add('resource:variable');
  }

  if (BOON_MECHANICS.repose.test(lower)) {
    tags.add('resource:per-repose');
  }
  if (BOON_MECHANICS.recovery.test(lower)) {
    tags.add('resource:per-recovery');
  }
  if (BOON_MECHANICS.limitedUses.test(lower)) {
    tags.add('resource:limited');
  }

  if (BOON_MECHANICS.defence.test(lower)) {
    tags.add('mechanic:defence-bonus');
  }

  if (BOON_MECHANICS.reach.test(lower)) {
    tags.add('range:reach');
  }
  if (BOON_MECHANICS.extraDamage.test(lower)) {
    tags.add('mechanic:damage-bonus');
  }

  if (BOON_MECHANICS.minorAction.test(lower)) {
    tags.add('tempo:minor');
  }
  if (BOON_MECHANICS.reaction.test(lower)) {
    tags.add('tempo:reactive');
  }
  if (BOON_MECHANICS.concentration.test(lower)) {
    tags.add('tempo:sustained');
  }

  if (BOON_MECHANICS.spellcasting.test(lower)) {
    tags.add('mechanic:spellcasting');
  }
  if (BOON_MECHANICS.innateSpellcasting.test(lower)) {
    tags.add('mechanic:innate-spellcasting');
  }
  if (BOON_MECHANICS.cantrip.test(lower)) {
    tags.add('mechanic:cantrip');
  }
  if (BOON_MECHANICS.materialComponents.test(lower)) {
    tags.add('resource:material-cost');
  }

  return Array.from(tags);
}

/**
 * Extracts every tag of a boon or a feature.
 *
 * @param {string} name - Name
 * @param {string} bpLabel - Cost label, empty for a feature
 * @param {ProseView} view - Text of the entry
 * @param {SharedData} sharedData - Shared data
 * @returns {string[]} Sorted tags
 */
export function boonTags(
  name: string,
  bpLabel: string,
  view: ProseView,
  sharedData: SharedData,
): string[] {
  const titled = (text: string): string =>
    normalizeForTagging(`${name}\n${bpLabel}\n${text}`);
  const all = titled(view.text);
  const unread = titled(view.loose);
  return [
    ...new Set([
      ...view.stated,
      ...extractDamageTags(unread, sharedData),
      ...extractConditionTags(unread, sharedData),
      ...extractAbilitySaveTags(unread, sharedData),
      ...extractMovementTags(all, sharedData),
      ...extractItemMechanicTags(all),
      ...extractProficiencyTags(all),
      ...extractBoonMechanicTags(all, bpLabel),
    ]),
  ].sort();
}
