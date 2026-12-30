/**
 * @fileoverview Monster Metadata Generator
 * @description Projects the stat blocks of a sheet to monster records.
 *
 * @module scripts/metadata/generateMonsterMetadata
 * @version 5.0.0
 * @author Typeir
 * @since 2026-03-14
 */

import type { MonsterFeature } from '@/lib/types/feature';
import path from 'path';
import {
  applyAuthoredAspects,
  applyAuthoredFeatureAspects,
  extractAllTags,
  GameData,
  parseFirstProseParagraph,
  runGenerator,
  stampAnchors,
  type SharedData,
  type StorageAdapter,
} from '.';
import { extractStrataTags } from './aspectExtractors';
import { extractStatBlockFieldAspects } from './featureAspects';
import { goldenReader } from './golden/goldenFile';
import type { GoldenBlock, GoldenRecord } from './golden/types';
import { proseView, sourceLines, sourceOfRecord } from './golden/views';
import { boundariesOf, STAT_COMPONENTS } from './monster/outline';
import { readFeatures, type MonsterPage } from './monster/readFeatures';
import { findStatBlocks, type StatBlock } from './monster/statBlocks';
import {
  lethalityValue,
  readDefence,
  readHitPoints,
  readLethality,
  readList,
  readSaves,
  readScores,
  readSenses,
  readSpeed,
  readTierBonus,
  slotText,
  wholeNumber,
} from './monster/statSlots';
import { SLUG } from './parsingPatterns';

/** Tag groups that describe one record, never its parent. */
const OWN_TAGS = /^(meta|rarity):/;

/** Rarity by the least lethality it starts at. */
const RARITIES: ReadonlyArray<readonly [number, string]> = [
  [17, 'legendary'],
  [11, 'epic'],
  [5, 'rare'],
  [0, 'common'],
];

/**
 * Record of one stat block.
 *
 * @property {string[]} [tags] - Tags
 * @property {MonsterFeature[]} features - Features
 */
interface MonsterRecord extends Record<string, unknown> {
  tags: string[];
  features: MonsterFeature[];
}

/**
 * Drops the stats of every stat block, so a resistance is not read as damage dealt.
 *
 * @param {readonly GoldenBlock[]} blocks - Blocks
 * @returns {GoldenBlock[]} Copies without those slots
 */
function withoutStats(blocks: readonly GoldenBlock[]): GoldenBlock[] {
  return blocks.map((block) => ({
    ...block,
    slots: STAT_COMPONENTS.includes(block.component ?? '') ? {} : block.slots,
    blocks: withoutStats(block.blocks),
  }));
}

/**
 * Splits the size slot from words the size list does not have.
 *
 * @param {string | undefined} text - Size slot
 * @param {SharedData} sharedData - Shared game data
 * @returns {string | undefined} Size
 */
function sizeOf(
  text: string | undefined,
  sharedData: SharedData,
): string | undefined {
  const size = text?.toLowerCase();
  return (
    GameData.getSizes(sharedData)
      .map((name) => name.toLowerCase())
      .find((name) => size?.startsWith(name)) ?? size
  );
}

/**
 * Keeps a list only when it has entries.
 *
 * @param {T[]} list - List
 * @returns {T[] | undefined} The list, undefined when empty
 */
function filled<T>(list: T[]): T[] | undefined {
  return list.length > 0 ? list : undefined;
}

/**
 * Projects a creature.
 *
 * @param {StatBlock} stat - Stat block
 * @param {GoldenRecord} golden - Golden record of the page
 * @param {string} filePath - Path of the file
 * @param {SharedData} sharedData - Shared game data
 * @returns {Record<string, unknown>} Creature record without features
 */
function projectCreature(
  { block, title, anchor, image }: StatBlock,
  golden: GoldenRecord,
  filePath: string,
  sharedData: SharedData,
): Record<string, unknown> & { tags: string[] } {
  const { slots } = block;
  const { slug } = golden;
  const isFirst = findStatBlocks(golden.blocks)[0].block === block;
  const size = sizeOf(slotText(slots, 'size'), sharedData);
  const creatureType = slotText(slots, 'type')
    ?.replace(/\s*\(.*?\)/g, '')
    .toLowerCase();
  const lethality = readLethality(slots);
  const speed = readSpeed(slots);
  const senses = readSenses(slots, sharedData);
  const resistances = readList(slots, 'resistances');
  const immunities = readList(slots, 'immunities');
  const vulnerabilities = readList(slots, 'vulnerabilities');
  const conditionImmunities = readList(slots, 'conditionImmunities');
  const rarity =
    lethality &&
    RARITIES.find(([least]) => lethalityValue(lethality) >= least)?.[1];

  const tags = [
    ...extractAllTags(
      proseView(withoutStats(isFirst ? golden.blocks : [block])),
      filePath,
      sharedData,
      {
        contentType: 'monster',
        requireFlightMeasurement: true,
        source: sourceOfRecord(golden),
      },
    ),
    ...(creatureType ? [`creature:${creatureType}`] : []),
    ...(lethality ? ['meta:content:encounter', 'meta:content:monster'] : []),
    ...(rarity ? [`rarity:${rarity}`] : []),
    ...(size ? [`size:${size}`] : []),
    ...extractStatBlockFieldAspects(
      {
        resistances,
        immunities,
        vulnerabilities,
        conditionImmunities,
        senses,
        speed,
      },
      sharedData,
    ),
  ];
  const description = isFirst
    ? parseFirstProseParagraph(sourceLines(golden.blocks))
    : undefined;

  return {
    slug,
    subSlug: anchor || undefined,
    title:
      title ||
      slug
        .replace(SLUG.hyphensUnderscores, ' ')
        .replace(SLUG.titleCase, (letter) => letter.toUpperCase()),
    file: path.relative(process.cwd(), filePath).replace(SLUG.pathBackslash, '/'),
    link: `/library/monsters/${slug}${anchor && anchor !== slug ? `#${anchor}` : ''}`,
    size,
    creatureType,
    alignment: slotText(slots, 'alignment')?.toLowerCase(),
    defence: readDefence(slots),
    hp: readHitPoints(slots),
    poise: slotText(slots, 'poise'),
    stability: slotText(slots, 'stability'),
    speed,
    scores: readScores(slots),
    saves: readSaves(slots),
    skills: filled(readList(slots, 'skills')),
    damageResistances: filled(resistances),
    damageImmunities: filled(immunities),
    damageVulnerabilities: filled(vulnerabilities),
    conditionImmunities: filled(conditionImmunities),
    senses,
    languages: filled(readList(slots, 'languages')),
    cr: lethality,
    tierBonus: readTierBonus(slots),
    tags: [...new Set([...tags, ...extractStrataTags(tags, sharedData)])].sort(),
    image,
    indexVersion: 2,
    ...(description ? { description } : {}),
  };
}

/**
 * Projects an object, such as a plating, a blade or a drone.
 *
 * @param {StatBlock} stat - Stat block
 * @param {GoldenRecord} golden - Golden record of the page
 * @param {string} filePath - Path of the file
 * @param {SharedData} sharedData - Shared game data
 * @returns {Record<string, unknown>} Object record without features
 */
function projectObject(
  { block, title, anchor }: StatBlock,
  golden: GoldenRecord,
  filePath: string,
  sharedData: SharedData,
): Record<string, unknown> & { tags: string[] } {
  const { slug } = golden;
  const tags = [
    ...extractAllTags(proseView(withoutStats([block])), filePath, sharedData, {
      contentType: 'monster',
      requireFlightMeasurement: true,
      source: sourceOfRecord(golden),
    }),
    'meta:content:object',
    'meta:content:sheet',
  ];
  return {
    slug,
    subSlug: `${slug}-${anchor}`,
    title,
    file: path.relative(process.cwd(), filePath).replace(SLUG.pathBackslash, '/'),
    link: `/library/monsters/${slug}#${anchor}`,
    kind: 'object',
    defence: readDefence(block.slots),
    hp: readHitPoints(block.slots),
    damageThreshold: wholeNumber(slotText(block.slots, 'damageThreshold')),
    tags: [...new Set([...tags, ...extractStrataTags(tags, sharedData)])].sort(),
  };
}

/**
 * Projects a golden record to one record per stat block.
 *
 * @param {GoldenRecord} golden - Golden record
 * @param {string} filePath - Path of the file
 * @param {SharedData} sharedData - Shared game data
 * @returns {MonsterRecord[]} Records in reading order; the first creature carries the tags of all
 */
export function projectMonster(
  golden: GoldenRecord,
  filePath: string,
  sharedData: SharedData,
): MonsterRecord[] {
  const { slug, blocks, frontmatter } = golden;
  const page: MonsterPage = {
    slug,
    blocks,
    lines: sourceLines(blocks),
    boundaries: boundariesOf(blocks),
    sharedData,
  };
  const records = findStatBlocks(blocks).map((stat): MonsterRecord => {
    const project = stat.isObject ? projectObject : projectCreature;
    const features = readFeatures(stat.block, page);
    stampAnchors(features);
    applyAuthoredFeatureAspects(features, frontmatter);
    return { ...project(stat, golden, filePath, sharedData), features };
  });

  const parent = records.find(({ kind }) => kind !== 'object');
  if (parent) {
    const inner = records
      .filter((record) => record !== parent)
      .flatMap(({ tags }) => tags)
      .filter((tag) => !OWN_TAGS.test(tag));
    parent.tags = applyAuthoredAspects(
      [...new Set([...parent.tags, ...inner])].sort(),
      frontmatter,
    );
  }
  return records;
}

/** Reads the golden record of a sheet and its projection. */
const readMonster = goldenReader('monster', projectMonster);

/**
 * Reads one sheet.
 *
 * @param {string} filePath - Path of the file
 * @param {SharedData} sharedData - Shared game data
 * @returns {Promise<MonsterRecord[]>} Records
 */
export async function parseMonsterFile(
  filePath: string,
  sharedData: SharedData,
): Promise<MonsterRecord[]> {
  return (await readMonster(filePath, sharedData)).metadata;
}

/**
 * Generates the records of every sheet.
 *
 * @param {object} [options] - Configuration
 * @param {string} [options.contentDir] - Content directory
 * @param {RegExp} [options.filePattern] - File pattern
 * @param {StorageAdapter} [options.storage] - Database storage
 * @param {string} [options.fileFilter] - One file name to read
 * @returns {Promise<void>} Resolves when the files are written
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
    name: 'Monster Metadata Generator',
    contentType: 'monsters',
    filePattern: options.filePattern || /\.sheet\.mdx$/i,
    parseFile: readMonster,
    contentDir: options.contentDir,
    storage: options.storage,
    fileFilter: options.fileFilter,
    metadataVersion: '5.0.0',
  });
}
