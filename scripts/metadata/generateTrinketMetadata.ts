/**
 * @fileoverview Trinket Metadata Generator
 * @description Parses .mdx files from the trinkets directory and extracts metadata
 * including item type
 *
 * @module scripts/metadata/generateTrinketMetadata
 * @version 2.0.0
 * @author Typeir
 * @since 2026-03-14
 */

import { toNativeMeasure } from '@/lib/units/nativeMeasure';
import path from 'path';
import {
  GameData,
  applyAuthoredAspects,
  clean,
  extractAllTags,
  normalizeWeight,
  plain,
  runGenerator,
  type SharedData,
  type StorageAdapter,
} from '.';
import { readGolden } from './golden/compileGolden';
import { findBlocks, findComponents } from './golden/findBlocks';
import { goldenReader } from './golden/goldenFile';
import type { GoldenBlock, GoldenRecord } from './golden/types';
import {
  effectsOf,
  findImage,
  pageTitle,
  proseView,
  sentencesOf,
  sourceOfRecord,
} from './golden/views';

/** Label an item writes its damage type under. */
const DAMAGE_TYPE_LINE = /^\*\*Damage Type\*\*:\s*(.+)$/m;

/** A stat line of an item. */
const STAT_LINE = /^\*\*\w[^:]*:/;

/** A property with its effect in brackets. */
const SPECIAL_PROPERTY = /special\s*\(([^)]+)\)/i;

/**
 * Splits a list and drops its markup.
 *
 * @param {string} text - Comma-separated text
 * @returns {string[]} Lower-case entries
 */
function listOf(text: string): string[] {
  return text
    .split(',')
    .map((entry) => plain(entry).toLowerCase())
    .filter(Boolean);
}

/**
 * Reads the first prose of a trinket.
 *
 * @param {GoldenBlock} host - Trinket block
 * @returns {string | undefined} Description, one line per source line
 */
function readDescription(host: GoldenBlock): string | undefined {
  const first = host.prose.find(({ text }) => !text.startsWith('>'));
  if (!first || STAT_LINE.test(first.text)) return undefined;
  return first.text.split('\n').map(plain).filter(Boolean).join('\n');
}

/**
 * Reads the stats the slots state.
 *
 * @param {GoldenRecord['slots']} slots - Slots of the trinket
 * @returns {Record<string, unknown>} Damage, properties, range and weight
 */
function readStats(slots: GoldenRecord['slots']): Record<string, unknown> {
  const stats: Record<string, unknown> = {};
  const damage = clean(slots.damage?.text ?? '');
  if (damage && damage !== '—' && damage !== '-') stats.damage = damage;
  if (slots.properties) {
    const text = clean(slots.properties.text);
    stats.properties = listOf(
      text.replace(new RegExp(SPECIAL_PROPERTY.source, 'gi'), 'special'),
    );
    const special = text.match(SPECIAL_PROPERTY);
    if (special) stats.specialEffects = listOf(special[1]);
  }
  if (slots.range) stats.range = toNativeMeasure(clean(slots.range.text));
  if (slots.burden) {
    Object.assign(stats, normalizeWeight(clean(slots.burden.text)));
  }
  return stats;
}

/**
 * Reads the save and the conditions the prose states.
 *
 * @param {GoldenBlock} host - Trinket block
 * @param {SharedData} sharedData - Shared data
 * @returns {Record<string, unknown>} First save with a difficulty, and the conditions inflicted
 */
function readMechanics(
  host: GoldenBlock,
  sharedData: SharedData,
): Record<string, unknown> {
  const clauses = sentencesOf([host]).flatMap(({ clause }) => clause ?? []);
  const mechanics: Record<string, unknown> = {};
  const save = clauses.find(
    (clause) => clause.rule === 'save' && /^\d+$/.test(clause.dc ?? ''),
  );
  if (save?.rule === 'save') {
    const ability = GameData.getAbilities(sharedData).find(
      ({ short }) => short.toLowerCase() === save.stat,
    );
    mechanics.savingThrow = {
      dc: Number(save.dc),
      ability: ability?.long.toLowerCase() ?? save.stat,
    };
  }
  const conditions = new Set(
    clauses.flatMap((clause) =>
      effectsOf(clause).flatMap((effect) => effect.conditions),
    ),
  );
  if (conditions.size > 0) mechanics.inflictsConditions = [...conditions];
  return mechanics;
}

/**
 * Projects a golden record to a trinket record.
 *
 * @param {GoldenRecord} golden - Golden record
 * @param {string} filePath - Path of the file
 * @param {SharedData} sharedData - Shared data
 * @returns {object} Trinket metadata
 */
export function projectTrinket(
  golden: GoldenRecord,
  filePath: string,
  sharedData: SharedData,
): object {
  const { slug, frontmatter, blocks, slots } = golden;
  const host =
    findComponents(blocks, 'Trinket')[0] ??
    findBlocks(blocks, ({ prose }) => prose.length > 0)[0];
  const damageType = proseView(blocks).text.match(DAMAGE_TYPE_LINE)?.[1];
  const description = host && readDescription(host);
  const image = findImage(blocks);

  return {
    slug,
    title: pageTitle(blocks),
    file: path.relative(process.cwd(), filePath).replace(/\\/g, '/'),
    link: `/library/items/trinkets/${slug}`,
    itemType: clean(slots.category?.text ?? '') || 'adventuring gear',
    ...(damageType ? { damageType: clean(damageType).toLowerCase() } : {}),
    ...readStats(slots),
    ...(host ? readMechanics(host, sharedData) : {}),
    tags: applyAuthoredAspects(
      extractAllTags(proseView(blocks), filePath, sharedData, {
        contentType: 'generic',
        source: sourceOfRecord(golden),
      }),
      frontmatter,
    ),
    ...(description ? { description } : {}),
    ...(image ? { image } : {}),
  };
}

/**
 * Parses trinket metadata from raw MDX source.
 *
 * @param {string} raw - MDX source
 * @param {string} filePath - Path of the file
 * @param {SharedData} sharedData - Shared data
 * @returns {object} Trinket metadata
 */
export function parseTrinketSource(
  raw: string,
  filePath: string,
  sharedData: SharedData,
): object {
  return projectTrinket(
    readGolden(raw, filePath, sharedData, 'trinket'),
    filePath,
    sharedData,
  );
}

/**
 * Generates the metadata of every trinket.
 *
 * @param {{ contentDir?: string; filePattern?: RegExp; storage?: StorageAdapter; fileFilter?: string }} [options] - Generator options
 * @returns {Promise<void>} Resolves when every file is written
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
    name: 'Trinket Metadata Generator',
    contentType: 'trinkets',
    filePattern: options.filePattern || /\.trinket\.mdx$/,
    parseFile: goldenReader('trinket', projectTrinket),
    contentDir: options.contentDir,
    storage: options.storage,
    fileFilter: options.fileFilter,
    metadataVersion: '2.0.0',
  });
}
