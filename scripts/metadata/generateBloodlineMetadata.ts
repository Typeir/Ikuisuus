/**
 * @fileoverview Bloodline Metadata Generator
 * @description Parses `.bloodline.mdx` files into metadata
 *
 * @module scripts/metadata/generateBloodlineMetadata
 * @version 1.0.0
 * @author Typeir
 * @since 2026-04-08
 */

import { DEFAULT_BOON_POINTS } from '@/modules/library/domain/bloodlineSlots';
import { toNativeMeasure } from '@/lib/units/nativeMeasure';
import path from 'path';
import {
  applyAuthoredFeatureAspects,
  extractAllTags,
  parseDescription,
  runGenerator,
  stampAnchors,
  type SharedData,
  type StorageAdapter,
} from '.';
import { readBoons } from './bloodlineBoons';
import { boonTags } from './bloodlineTags';
import { findComponents } from './golden/findBlocks';
import { goldenReader } from './golden/goldenFile';
import type { GoldenBlock, GoldenRecord, GoldenSlot } from './golden/types';
import {
  pageTitle,
  proseView,
  sourceLines,
  sourceOfRecord,
} from './golden/views';
import { SLUG } from './parsingPatterns';

/**
 * A core feature trait
 *
 * @property {string} id - `${slug}:${anchorSlug(name)}`
 * @property {string} name - Heading text
 * @property {string[]} tags - Aspects extracted from the trait's body
 * @property {{ start: number; end: number }} source - 0-based line range in the file
 */
interface CoreFeatureShard {
  id: string;
  name: string;
  tags: string[];
  source: { start: number; end: number };
}

/**
 * Reads the core features as shards.
 *
 * @param {readonly GoldenBlock[]} blocks - Blocks of the page
 * @param {readonly string[]} lines - Lines of the page
 * @param {string} slug - Bloodline slug
 * @param {SharedData} sharedData - Shared data
 * @returns {CoreFeatureShard[]} Features that have tags, with 0-based lines
 */
function readCoreFeatures(
  blocks: readonly GoldenBlock[],
  lines: readonly string[],
  slug: string,
  sharedData: SharedData,
): CoreFeatureShard[] {
  const start = lines.findIndex((line) => /^##\s+Core Features$/.test(line));
  if (start === -1) return [];
  const next = lines.findIndex(
    (line, index) => index > start && /^##\s/.test(line),
  );
  const end = next === -1 ? lines.length : next;
  const heads = lines.flatMap((line, index) =>
    index > start && index < end && /^###\s/.test(line) ? [index] : [],
  );
  return heads.flatMap((head, order) => {
    const until = heads[order + 1] ?? end;
    const name = lines[head].replace(/^###\s+/, '').replace(/\*\*/g, '').trim();
    const view = proseView(blocks, { from: head + 2, to: until });
    const tags = boonTags(name, '', view, sharedData);
    const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return tags.length > 0
      ? [{ id: `${slug}:${id}`, name, tags, source: { start: head, end: until } }]
      : [];
  });
}

/**
 * Reads the entries of a slot that may hold a list.
 *
 * @param {GoldenSlot | undefined} slot - Slot
 * @returns {string[]} Entries, or the whole value when it holds no list
 */
function slotItems(slot: GoldenSlot | undefined): string[] {
  const text = slot?.text ?? '';
  const listed = text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith('- '))
    .map((line) => line.slice(2).trim());
  return (listed.length > 0 ? listed : [text]).filter(Boolean);
}

/**
 * Reads the boon points of a bloodline.
 *
 * @param {readonly GoldenBlock[]} blocks - Blocks of the page
 * @returns {number | undefined} Points, or undefined when the page has no boons
 */
function readBoonBudget(blocks: readonly GoldenBlock[]): number | undefined {
  const [boons] = findComponents(blocks, 'Boons');
  if (!boons) return undefined;
  return Number(boons.attributes.points ?? DEFAULT_BOON_POINTS);
}

/**
 * Projects a golden record to a bloodline record.
 *
 * @param {GoldenRecord} golden - Golden record
 * @param {string} filePath - Path of the file
 * @param {SharedData} sharedData - Shared data
 * @returns {object} Bloodline metadata
 */
export function projectBloodline(
  golden: GoldenRecord,
  filePath: string,
  sharedData: SharedData,
): object {
  const { slug, frontmatter, blocks, slots } = golden;
  const lines = sourceLines(blocks);
  const description = parseDescription(lines.join('\n'));
  const boons = readBoons(blocks, lines, sharedData);
  const features = readCoreFeatures(blocks, lines, slug, sharedData);
  stampAnchors(features);
  stampAnchors(boons);
  for (const { subOptions } of boons) if (subOptions) stampAnchors(subOptions);
  applyAuthoredFeatureAspects(features, frontmatter);
  applyAuthoredFeatureAspects(boons, frontmatter);

  return {
    slug,
    title: pageTitle(blocks),
    file: path.relative(process.cwd(), filePath).replace(SLUG.pathBackslash, '/'),
    link: `/library/character-creation/bloodlines/${slug}`,
    abilityScores: slotItems(slots.abilityScores),
    movementSpeeds: slotItems(slots.speeds).map((text) => toNativeMeasure(text)),
    senses: slotItems(slots.senses).map((text) => toNativeMeasure(text)),
    size: slotItems(slots.size),
    creatureTypes: slotItems(slots.creatureTypes),
    age: slotItems(slots.age)[0],
    boonBudget: readBoonBudget(blocks),
    boons,
    features,
    tags: [
      ...new Set([
        ...extractAllTags(proseView(blocks), filePath, sharedData, {
          contentType: 'generic',
          source: sourceOfRecord(golden),
        }),
        ...boons.flatMap(({ tags }) => tags),
        ...features.flatMap(({ tags }) => tags),
      ]),
    ].sort(),
    indexVersion: 1,
    ...(description ? { description } : {}),
  };
}

/**
 * Reads one bloodline file.
 *
 * @param {string} filePath - Path of the file
 * @param {SharedData} sharedData - Shared data
 * @returns {Promise<object>} Bloodline metadata
 */
export async function parseBloodlineFile(
  filePath: string,
  sharedData: SharedData,
): Promise<object> {
  return (await readBloodline(filePath, sharedData)).metadata;
}

/** Reads the golden record of a bloodline and its projection. */
const readBloodline = goldenReader('bloodline', projectBloodline);

/**
 * Generates the metadata of every bloodline.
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
    name: 'Bloodline Metadata Generator',
    contentType: 'bloodlines',
    filePattern: options.filePattern || /\.bloodline\.mdx$/,
    parseFile: readBloodline,
    contentDir: options.contentDir,
    storage: options.storage,
    fileFilter: options.fileFilter,
    metadataVersion: '1.0.1',
  });
}
