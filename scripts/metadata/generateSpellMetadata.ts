/**
 * @fileoverview Spell Metadata Generator
 * @description Parses Damocles spell entries in MDX format.
 *
 * @module scripts/metadata/generateSpellMetadata
 * @version 2.0.0
 * @author Typeir
 * @since 2026-03-14
 */

import path from 'path';
import {
  applyAuthoredAspects,
  extractAbilitySaveTags,
  extractConditionTags,
  extractDamageTags,
  extractOrganizationalTags,
  GameData,
  parseDescription,
  runGenerator,
  type SharedData,
  type StorageAdapter,
} from '.';
import { extractDerivedAspects, extractStrataTags } from './aspectExtractors';
import { readGolden } from './golden/compileGolden';
import { goldenReader } from './golden/goldenFile';
import type { GoldenRecord } from './golden/types';
import {
  pageTitle,
  proseView,
  sourceLines,
  sourceOfRecord,
} from './golden/views';
import { SLUG } from './parsingPatterns';
import { SPELL_TAGS } from './spellPatterns';
import { readSpellSource } from './spellSource';
import { MONSTER_MECHANICS } from './taggingPatterns';
import { stripCitations } from './taggingUtils';

/**
 * Generates gameplay tags from spell content.
 *
 * @param {GoldenRecord} golden - Golden record
 * @param {object} metadata - Parsed spell metadata
 * @param {SharedData} sharedData - Shared game data
 * @returns {string[]} Deduplicated tag array
 */
function generateSpellTags(
  { blocks, slots }: GoldenRecord,
  metadata: Record<string, unknown>,
  sharedData: SharedData,
): string[] {
  const tags: string[] = [];
  const view = proseView(blocks);
  const range = slots.range ? `Range: ${slots.range.text}\n` : '';
  const bare = (text: string): string =>
    stripCitations(text).replace(/[*_]+/g, ' ');
  const prose = bare(`${range}${view.text}`);
  const unread = bare(view.loose);

  if (metadata.level !== undefined) {
    tags.push(
      metadata.level === 0 ? 'level:cantrip' : `level:${metadata.level}`,
    );
  }
  if (metadata.quality)
    tags.push(`rarity:${(metadata.quality as string).toLowerCase()}`);
  if (metadata.concentration) tags.push('tempo:sustained');
  if (
    metadata.duration &&
    !/instant/i.test(String(metadata.duration)) &&
    !metadata.concentration
  ) {
    tags.push('tempo:persistent');
  }
  if (metadata.verbal) tags.push('component:verbal');
  if (metadata.somatic) tags.push('component:somatic');
  if (metadata.material) tags.push('component:material');

  tags.push(
    ...view.stated,
    ...extractDamageTags(unread, sharedData),
    ...extractConditionTags(unread, sharedData),
    ...extractAbilitySaveTags(unread, sharedData),
  );

  const mechanics = GameData.getMechanicTypes(sharedData);
  for (const mechanic of mechanics) {
    if (new RegExp(`\\b${mechanic}\\b`, 'i').test(prose))
      tags.push(`mechanic:${mechanic.toLowerCase()}`);
  }

  if (MONSTER_MECHANICS.shapeshifting.test(prose)) {
    tags.push('mechanic:shapeshifting');
  }

  if (metadata.ritual || SPELL_TAGS.ritual.test(prose))
    tags.push('tempo:ritual');
  if (SPELL_TAGS.aoeShape.test(prose)) tags.push('delivery:area');

  tags.push(...extractDerivedAspects(prose, sharedData));
  tags.push(...extractStrataTags(tags, sharedData));

  return Array.from(new Set(tags));
}

/**
 * Projects a golden record to a spell record.
 *
 * @param {GoldenRecord} golden - Golden record
 * @param {string} filePath - Path of the file
 * @param {SharedData} sharedData - Shared game data
 * @returns {Record<string, unknown>} Spell metadata
 */
export function projectSpell(
  golden: GoldenRecord,
  filePath: string,
  sharedData: SharedData,
): Record<string, unknown> {
  const { slug, frontmatter, blocks } = golden;
  const { header, properties, components, spellLists, ritual } =
    readSpellSource(golden, sharedData);
  const source = sourceOfRecord(golden);
  const description = parseDescription(sourceLines(blocks).join('\n'));
  const fields = { ...header, ...properties, ...components, ritual };
  const tags = [
    ...new Set([
      ...generateSpellTags(golden, fields, sharedData),
      ...extractOrganizationalTags(filePath, process.cwd(), source),
    ]),
  ].sort();

  return {
    slug,
    title: pageTitle(blocks),
    file: path.relative(process.cwd(), filePath).replace(SLUG.pathBackslash, '/'),
    link: `/library/spells/${slug}`,
    ...header,
    ...properties,
    components: Object.keys(components).length > 0 ? components : undefined,
    tags: applyAuthoredAspects(tags, frontmatter),
    ...(source ? { source } : {}),
    ...(spellLists.length > 0 ? { spellLists } : {}),
    ...(description ? { description } : {}),
  };
}

/** Reads the golden record of a spell and its projection. */
const readSpell = goldenReader('spell', projectSpell);

/**
 * Reads one spell file.
 *
 * @param {string} filePath - Path of the file
 * @param {SharedData} sharedData - Shared game data
 * @returns {Promise<Record<string, unknown>>} Spell metadata
 */
export async function parseSpellFile(
  filePath: string,
  sharedData: SharedData,
): Promise<Record<string, unknown>> {
  return (await readSpell(filePath, sharedData)).metadata;
}

/**
 * Parses spell metadata from raw MDX source.
 *
 * @param {string} raw - MDX source
 * @param {string} filePath - Path of the file
 * @param {SharedData} sharedData - Shared game data
 * @returns {Record<string, unknown>} Spell metadata
 */
export function parseSpellSource(
  raw: string,
  filePath: string,
  sharedData: SharedData,
): Record<string, unknown> {
  return projectSpell(
    readGolden(raw, filePath, sharedData, 'spell'),
    filePath,
    sharedData,
  );
}

/**
 * Main generator function.
 *
 * @param {object} [options] - Configuration
 * @param {string} [options.contentDir] - Override content directory
 * @param {RegExp} [options.filePattern] - Override file pattern
 * @param {StorageAdapter} [options.storage] - Optional DB storage
 * @returns {Promise<void>}
 */
export async function main(
  options: {
    contentDir?: string;
    filePattern?: RegExp;
    storage?: StorageAdapter;
    fileFilter?: string;
  } = {},
): Promise<void> {
  await runGenerator({
    name: 'Spell Metadata Generator',
    contentType: 'spells',
    filePattern: options.filePattern || /\.spell\.mdx$/i,
    parseFile: readSpell,
    contentDir: options.contentDir,
    storage: options.storage,
    fileFilter: options.fileFilter,
    metadataVersion: '2.0.1',
  });
}
