/**
 * @fileoverview Vocation Metadata Generator
 * @description Parses `main.mdx` files from each vocation subdirectory and
 * extracts core traits, feature progression
 *
 * @module scripts/metadata/generateVocationMetadata
 * @version 1.0.0
 * @author Typeir
 * @since 2026-04-10
 */

import { formatDie } from '@/lib/utils/diceUtils';
import path from 'path';
import {
  applyAuthoredFeatureAspects,
  extractAllTags,
  getMetaSubdir,
  parseDescription,
  runGenerator,
  stampAnchors,
  type SharedData,
  type StorageAdapter,
} from '.';
import { extractFeatureGrants } from './extraction/grantsExtractor';
import { tagRangedFeatures, type RangedFeature } from './featureAspects';
import { GameData } from './gameData';
import { findComponents } from './golden/findBlocks';
import { goldenReader } from './golden/goldenFile';
import type { GoldenRecord } from './golden/types';
import {
  pageTitle,
  proseView,
  sourceLines,
  sourceOfRecord,
  type ProseView,
} from './golden/views';
import { SLUG } from './parsingPatterns';
import { declaredGrants } from './vocationGrants';
import { findFeature, pageHeadings } from './vocationHeadings';
import { readCoreTraits } from './vocationParsers';
import { readProgression } from './vocationProgression';
import {
  classifyArchetype,
  classifyProgression,
  parseSpecializations,
  parseSpellcastingAbility,
} from './vocationSpellcasting';

/**
 * Generates tags for a vocation based on its properties.
 *
 * @param {Record<string, unknown>} metadata - Parsed vocation metadata
 * @param {ProseView} view - Text of the page
 * @param {SharedData} sharedData - Shared game data
 * @param {string | undefined} source - Source book
 * @returns {string[]} Sorted, deduplicated tag array
 */
function buildVocationTags(
  metadata: Record<string, unknown>,
  view: ProseView,
  filePath: string,
  sharedData: SharedData,
  source: string | undefined,
): string[] {
  const tags = new Set<string>();

  tags.add(`archetype:${String(metadata.archetype).toLowerCase()}`);
  tags.add(`hit-die:${formatDie(metadata.hitDie as number)}`);

  const abilities = GameData.getAbilities(sharedData);
  const saves = metadata.savingThrows as string[];
  for (const save of saves) {
    const ability = abilities.find(
      (candidate) => candidate.long.toLowerCase() === save.toLowerCase(),
    );
    if (ability) tags.add(`save:${ability.short.toLowerCase()}`);
  }

  if (metadata.spellcasting) {
    const sc = metadata.spellcasting as {
      ability: string;
      progression: string;
    };
    tags.add(`spellcasting:${sc.progression.toLowerCase()}`);
    tags.add(`spellcasting-ability:${sc.ability.toLowerCase()}`);
  } else {
    tags.add('spellcasting:none');
  }

  const contentTags = extractAllTags(view, filePath, sharedData, {
    source,
  });
  for (const tag of contentTags) {
    tags.add(tag);
  }

  return [...tags].sort();
}

/**
 * Reads the spellcasting of a vocation.
 *
 * @param {GoldenRecord} golden - Golden record
 * @param {string[]} headers - Headers of the progression table
 * @returns {{ ability: string; progression: string } | undefined} Attribute and progression
 */
function readSpellcasting(
  { blocks }: GoldenRecord,
  headers: string[],
): { ability: string; progression: string } | undefined {
  const page = proseView(blocks).text;
  const section = findComponents(blocks, 'Feature').find(
    ({ heading }) => heading?.text.trim() === 'Spellcasting',
  );
  const ability = parseSpellcastingAbility(
    section ? proseView([section]).text : page,
  );
  const progression = classifyProgression(headers, page);
  return ability && progression ? { ability, progression } : undefined;
}

/**
 * Projects a golden record to a vocation record.
 *
 * @param {GoldenRecord} golden - Golden record
 * @param {string} filePath - Path of the file
 * @param {SharedData} sharedData - Shared data
 * @returns {Record<string, unknown>} Vocation metadata without its specializations
 */
export function projectVocation(
  golden: GoldenRecord,
  filePath: string,
  sharedData: SharedData,
): Record<string, unknown> {
  const { blocks, slots, frontmatter } = golden;
  const slug = path.basename(path.dirname(filePath));
  const lines = sourceLines(blocks);
  const headings = pageHeadings(blocks);
  const description = parseDescription(lines.join('\n'));
  const traits = readCoreTraits(slots);
  const progression = readProgression(blocks);
  const grantsByName = declaredGrants(frontmatter);

  const features = progression.features.map((feature) => {
    const place = findFeature(headings, lines, feature.name);
    const prose = place
      ? lines.slice(place.startLine - 1, place.endLine).join('\n')
      : '';
    const grants = extractFeatureGrants(feature.name, prose, grantsByName);
    return {
      ...feature,
      ...(place ?? {}),
      ...(grants.length > 0 ? { grants } : {}),
    };
  });
  tagRangedFeatures(features as RangedFeature[], blocks, sharedData);
  stampAnchors(features);
  applyAuthoredFeatureAspects(features, frontmatter);

  const spellcasting = progression.hasSpellSlots
    ? readSpellcasting(golden, progression.headers)
    : undefined;
  const metadata: Record<string, unknown> = {
    slug,
    title: pageTitle(blocks),
    file: path.relative(process.cwd(), filePath).replace(SLUG.pathBackslash, '/'),
    link: `/library/character-creation/vocations/${slug}/main`,
    archetype: classifyArchetype(spellcasting?.progression ?? null),
    ...traits,
    spellcasting,
    features,
    indexVersion: 1,
    ...(description ? { description } : {}),
  };
  return {
    ...metadata,
    tags: buildVocationTags(
      metadata,
      proseView(blocks),
      filePath,
      sharedData,
      sourceOfRecord(golden),
    ),
  };
}

/** Reads the golden record of a vocation and its projection. */
const readVocation = goldenReader('vocation', projectVocation);

/**
 * Reads one vocation file with the specializations beside it.
 *
 * @param {string} filePath - Path of the file
 * @param {SharedData} sharedData - Shared data
 * @returns {Promise<{ golden: GoldenRecord; metadata: Record<string, unknown> }>} Golden record and metadata
 */
export async function parseVocationFile(
  filePath: string,
  sharedData: SharedData,
): Promise<{ golden: GoldenRecord; metadata: Record<string, unknown> }> {
  const { golden, metadata } = await readVocation(filePath, sharedData);
  const specializations = await parseSpecializations(filePath);
  return { golden, metadata: { ...metadata, specializations } };
}

/**
 * Resolves the output path for a vocation metadata file.
 *
 * @param {string} sourceFilePath - Absolute path to main.mdx
 * @param {string} contentType - Content type key
 * @param {string} backend - 'pg' or 'fs'
 * @param {string} locale - Locale code
 * @returns {string} Absolute output path
 */
function resolveVocationOutputPath(
  sourceFilePath: string,
  contentType: string,
  locale: string,
): string {
  const parentDir = path.basename(path.dirname(sourceFilePath));
  const subdir = getMetaSubdir(contentType);
  return path.join(
    process.cwd(),
    '.meta',
    locale,
    subdir,
    `${parentDir}.metadata.json`,
  );
}

/**
 * Main entry point for vocation metadata generation.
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
    name: 'Vocation Metadata Generator',
    contentType: 'vocations',
    filePattern: options.filePattern || /\.vocation\.mdx$/,
    parseFile: parseVocationFile,
    recursive: true,
    resolveOutputPath: resolveVocationOutputPath,
    contentDir: options.contentDir,
    storage: options.storage,
    fileFilter: options.fileFilter,
    metadataVersion: '1.0.0',
  });
}
