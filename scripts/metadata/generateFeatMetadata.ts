/**
 * @fileoverview Feat Metadata Generator
 * @description Parses plain `.mdx` files in `src/content/{locale}/character-creation/feats/`
 * and emits `.metadata.json` sidecars consumed by `/api/feats`.
 *
 * @module scripts/metadata/generateFeatMetadata
 * @version 1.1.0
 * @author Typeir
 * @since 2026-05-08
 */

import path from 'path';
import {
  extractAllTags,
  featureAnchor,
  parseDescription,
  runGenerator,
  type SharedData,
  type StorageAdapter,
} from '.';
import { extractFeatureGrants } from './extraction/grantsExtractor';
import { blockFeatures, bulletFeatures } from './golden/features';
import { readGolden } from './golden/compileGolden';
import { goldenReader } from './golden/goldenFile';
import type { GoldenRecord, GoldenSlot } from './golden/types';
import {
  pageTitle,
  proseView,
  sourceLines,
  sourceOfRecord,
} from './golden/views';
import { SLUG } from './parsingPatterns';

/**
 * Derives a `library/character-creation/feats/…` link from a file path.
 *
 * @description A feat in a subfolder is served at the path it sits on
 *
 * @param {string} filePath - Absolute path to the feat file
 * @param {string} slug - URL-friendly identifier
 * @returns {string} Page-level link
 */
function deriveFeatLink(filePath: string, slug: string): string {
  const segments = filePath.replace(/\\/g, '/').split('/').filter(Boolean);
  const featsIdx = segments.lastIndexOf('feats');
  const folders =
    featsIdx === -1 ? [] : segments.slice(featsIdx + 1, segments.length - 1);

  return `/library/character-creation/feats/${[...folders, slug].join('/')}`;
}

/** Attribute names and their short keys. */
const ABILITY_KEYS: Readonly<Record<string, string>> = {
  strength: 'str',
  dexterity: 'dex',
  constitution: 'con',
  wisdom: 'wis',
  charisma: 'cha',
};

/** A prerequisite that states there is none. */
const NO_PREREQUISITE = /no attribute prerequisite|no prerequisite/i;

/** A line of its own that states the prerequisite. */
const PREREQUISITE_LINE = /^_(prerequisites?\s*:.*)_$/i;

/**
 * Finds the prerequisite: the slot, or a line of the page.
 *
 * @param {GoldenRecord} golden - Golden record
 * @returns {string | undefined} Prerequisite with its label
 */
function readPrerequisite({ slots, blocks }: GoldenRecord): string | undefined {
  if (slots.prerequisite) return `Prerequisite: ${slots.prerequisite.text}`;
  return sourceLines(blocks)
    .map((line) => line.match(PREREQUISITE_LINE)?.[1])
    .find((text) => text !== undefined);
}

/**
 * Reads the attribute increase of a feat.
 *
 * @param {GoldenSlot | undefined} slot - Ability slot
 * @returns {{ abilities: string[]; amount: number } | undefined} Attributes to choose from, and the increase
 */
function readAbilityIncrease(
  slot: GoldenSlot | undefined,
): { abilities: string[]; amount: number } | undefined {
  const abilities = (slot?.text.toLowerCase().match(/[a-z]+/g) ?? []).flatMap(
    (word) => ABILITY_KEYS[word] ?? [],
  );
  return abilities.length > 0
    ? { abilities: [...new Set(abilities)], amount: 1 }
    : undefined;
}

/**
 * Reads the grants the frontmatter declares.
 *
 * @param {Record<string, unknown>} frontmatter - Frontmatter
 * @param {string} title - Feat title
 * @returns {Record<string, string[]> | undefined} Grants by feature name
 */
function declaredGrants(
  frontmatter: Record<string, unknown>,
  title: string,
): Record<string, string[]> | undefined {
  const grants = frontmatter.grants ?? frontmatter.Grants;
  return Array.isArray(grants)
    ? { [title]: grants as string[] }
    : (grants as Record<string, string[]> | undefined);
}

/**
 * Projects a golden record to a feat record.
 *
 * @param {GoldenRecord} golden - Golden record
 * @param {string} filePath - Path of the file
 * @param {SharedData} sharedData - Shared data
 * @returns {object} Feat metadata
 */
export function projectFeat(
  golden: GoldenRecord,
  filePath: string,
  sharedData: SharedData,
): object {
  const { slug, frontmatter, blocks, slots } = golden;
  const lines = sourceLines(blocks);
  const body = lines.join('\n');
  const title = pageTitle(blocks);
  const flag = slots.repeatable?.text;
  const repeatable = frontmatter.repeatable === true || flag === 'true';
  const category = slots.category?.text.toLowerCase();
  const description = parseDescription(
    lines.filter((line) => !PREREQUISITE_LINE.test(line)).join('\n'),
  );
  const prerequisite = readPrerequisite(golden);
  const abilityIncrease = readAbilityIncrease(slots.ability);
  const grants = extractFeatureGrants(
    title,
    body,
    declaredGrants(frontmatter, title),
  );
  const features = [...blockFeatures(blocks), ...bulletFeatures(blocks, lines)]
    .sort((left, right) => left.startLine - right.startLine)
    .map(({ name, startLine, endLine, view }) => ({
      name,
      anchor: featureAnchor(name),
      startLine,
      endLine,
      tags: extractAllTags(view, filePath, sharedData, {
        contentType: 'generic',
      }),
    }));

  return {
    slug,
    title,
    file: path.relative(process.cwd(), filePath).replace(SLUG.pathBackslash, '/'),
    link: deriveFeatLink(filePath, slug),
    hasPrerequisite:
      prerequisite !== undefined && !NO_PREREQUISITE.test(prerequisite),
    tags: [
      ...extractAllTags(proseView(blocks), filePath, sharedData, {
        contentType: 'generic',
        source: sourceOfRecord(golden),
      }),
      ...(repeatable ? ['repeatable'] : []),
    ].sort(),
    indexVersion: 1,
    ...(category ? { category } : {}),
    ...(description ? { description } : {}),
    ...(prerequisite ? { prerequisite } : {}),
    ...(abilityIncrease ? { abilityIncrease } : {}),
    ...(features.length > 0 ? { features } : {}),
    ...(grants.length > 0 ? { grants } : {}),
    ...(repeatable ? { repeatable: true } : {}),
  };
}

/**
 * Parses feat metadata from raw MDX source.
 *
 * @param {string} raw - MDX source
 * @param {string} filePath - Path of the file
 * @param {SharedData} sharedData - Shared data
 * @returns {object} Feat metadata
 */
export function parseFeatSource(
  raw: string,
  filePath: string,
  sharedData: SharedData,
): object {
  return projectFeat(
    readGolden(raw, filePath, sharedData, 'feat'),
    filePath,
    sharedData,
  );
}

/**
 * Generates the metadata of every feat.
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
    name: 'Feat Metadata Generator',
    contentType: 'feats',
    filePattern: options.filePattern || /\.feat\.mdx$/,
    recursive: true,
    parseFile: goldenReader('feat', projectFeat),
    contentDir: options.contentDir,
    storage: options.storage,
    fileFilter: options.fileFilter,
    metadataVersion: '1.1.1',
  });
}
