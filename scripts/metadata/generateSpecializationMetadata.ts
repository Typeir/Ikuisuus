/**
 * @fileoverview Specialization Metadata Generator
 * @description Parses `.specialization.mdx` files and extracts title, flavor,
 * vocation, specialization type, features, optional always-prepared spell
 * tables
 *
 * @module scripts/metadata/generateSpecializationMetadata
 * @version 1.0.0
 * @author Typeir
 * @since 2026-04-10
 */

import path from 'path';
import {
  applyAuthoredFeatureAspects,
  extractAllTags,
  findTitleIndex,
  parseDescription,
  runGenerator,
  stampAnchors,
  type SharedData,
  type StorageAdapter,
} from '.';
import { extractFeatureGrants } from './extraction/grantsExtractor';
import { tagRangedFeatures, type RangedFeature } from './featureAspects';
import { goldenReader } from './golden/goldenFile';
import type { GoldenRecord } from './golden/types';
import {
  pageTitle,
  proseView,
  sourceLines,
  sourceOfRecord,
} from './golden/views';
import { SLUG, TEXT } from './parsingPatterns';
import {
  parseAlwaysPreparedSpells,
  parseSpecializationSpellcasting,
} from './specializationParsers';
import { declaredGrants } from './vocationGrants';
import { levelFeatures, pageHeadings } from './vocationHeadings';
import { FLAVOR, SPECIALIZATION_TYPES } from './vocationPatterns';

/**
 * Determines the specialization type from the title text.
 *
 * @param {string} title - Specialization title
 * @returns {string} Matched type or "Subclass"
 */
function classifySpecializationType(title: string): string {
  for (const { pattern, type } of SPECIALIZATION_TYPES) {
    if (pattern.test(title)) return type;
  }
  return 'Subclass';
}

/**
 * Extracts the italic flavor line below the H1 title.
 *
 * @param {string[]} lines - File lines
 * @returns {string | undefined} Flavor text without underscores
 */
function parseFlavor(lines: string[]): string | undefined {
  const start = Math.max(findTitleIndex(lines), 0);
  for (let i = start; i < Math.min(lines.length, start + 10); i++) {
    const trimmed = lines[i].trim();
    if (
      FLAVOR.underscoreItalic.test(trimmed) ||
      FLAVOR.asteriskItalic.test(trimmed)
    ) {
      return trimmed.replace(TEXT.italicWrap, '').trim();
    }
  }
  return undefined;
}

/**
 * Projects a golden record to a specialization record.
 *
 * @param {GoldenRecord} golden - Golden record
 * @param {string} filePath - Path of the file
 * @param {SharedData} sharedData - Shared data
 * @returns {Record<string, unknown>} Specialization metadata
 */
export function projectSpecialization(
  golden: GoldenRecord,
  filePath: string,
  sharedData: SharedData,
): Record<string, unknown> {
  const { slug, blocks, slots, frontmatter } = golden;
  const lines = sourceLines(blocks);
  const body = lines.join('\n');
  const title = pageTitle(blocks);
  const vocation =
    slots.vocation?.text ?? path.basename(path.dirname(filePath));
  const specializationType = classifySpecializationType(title);
  const description = parseDescription(body);
  const preparedSpells = parseAlwaysPreparedSpells(body);
  const spellcasting = parseSpecializationSpellcasting(body);
  const grantsByName = declaredGrants(frontmatter);

  const features = levelFeatures(pageHeadings(blocks), lines).map((feature) => {
    const prose = lines
      .slice(feature.startLine - 1, feature.endLine)
      .join('\n');
    const grants = extractFeatureGrants(feature.name, prose, grantsByName);
    return { ...feature, ...(grants.length > 0 ? { grants } : {}) };
  });
  tagRangedFeatures(features as RangedFeature[], blocks, sharedData);
  stampAnchors(features);
  applyAuthoredFeatureAspects(features, frontmatter);

  const tags = new Set([
    `vocation:${vocation}`,
    `specialization:${specializationType.toLowerCase()}`,
    ...(spellcasting
      ? [
          `spellcasting:${spellcasting.progression.toLowerCase()}`,
          `spellcasting-ability:${spellcasting.ability.toLowerCase()}`,
        ]
      : []),
    ...(preparedSpells ? ['mechanic:always-prepared-spells'] : []),
    ...extractAllTags(proseView(blocks), filePath, sharedData, {
      source: sourceOfRecord(golden),
    }),
  ]);

  return {
    slug,
    title,
    file: path.relative(process.cwd(), filePath).replace(SLUG.pathBackslash, '/'),
    link: `/library/character-creation/vocations/${vocation}/${slug}`,
    vocation,
    specializationType,
    flavor: parseFlavor(lines),
    spellcasting,
    preparedSpells,
    features,
    tags: [...tags].sort(),
    indexVersion: 1,
    ...(description ? { description } : {}),
  };
}

/**
 * Main entry point for specialization metadata generation.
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
    name: 'Specialization Metadata Generator',
    contentType: 'specializations',
    filePattern: options.filePattern || /\.specialization\.mdx$/,
    parseFile: goldenReader('specialization', projectSpecialization),
    recursive: true,
    contentDir: options.contentDir,
    storage: options.storage,
    fileFilter: options.fileFilter,
    metadataVersion: '1.0.1',
  });
}
