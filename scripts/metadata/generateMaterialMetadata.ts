/**
 * @fileoverview Material metadata generator.
 * @description Reads each `.material.mdx` page into one metadata row.
 *
 * @module scripts/metadata/generateMaterialMetadata
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-29
 */

import path from 'path';
import {
  applyAuthoredAspects,
  extractAllTags,
  normalizeWeight,
  plain,
  runGenerator,
  type SharedData,
  type StorageAdapter,
} from '.';
import { findComponents } from './golden/findBlocks';
import { goldenReader } from './golden/goldenFile';
import type { GoldenRecord } from './golden/types';
import {
  findImage,
  pageTitle,
  proseView,
  sourceOfRecord,
} from './golden/views';
import { SLUG } from './parsingPatterns';

/**
 * Aspect prefix that names a form.
 */
const FORM_PREFIX = 'form:';

/**
 * Reads the forms a material has from its aspects.
 *
 * @param {string[]} tags - Aspects of the page
 * @returns {string[]} Form names without the prefix
 */
export function formsOf(tags: string[]): string[] {
  return tags
    .filter((tag) => tag.startsWith(FORM_PREFIX))
    .map((tag) => tag.slice(FORM_PREFIX.length));
}

/**
 * Reads the first paragraph of the material.
 *
 * @param {GoldenRecord} golden - Golden record
 * @returns {string | undefined} Description text
 */
function describe({ blocks }: GoldenRecord): string | undefined {
  const [host] = findComponents(blocks, 'Material');
  const text = host?.prose.find((prose) => !/^[|>#]/.test(prose.text))?.text;
  return text?.split('\n').map(plain).join('\n') || undefined;
}

/**
 * Projects a golden record to a material record.
 *
 * @param {GoldenRecord} golden - Golden record
 * @param {string} filePath - Path of the file
 * @param {SharedData} sharedData - Shared game data
 * @returns {Record<string, unknown>} Material metadata, without the slots the page does not write
 */
export function projectMaterial(
  golden: GoldenRecord,
  filePath: string,
  sharedData: SharedData,
): Record<string, unknown> {
  const { slug, frontmatter, slots, blocks } = golden;
  const slot = (name: string): string | undefined =>
    slots[name]?.text || undefined;
  const tags = applyAuthoredAspects(
    extractAllTags(proseView(blocks), filePath, sharedData, {
      contentType: 'generic',
      source: sourceOfRecord(golden),
    }),
    frontmatter,
  );
  const burden = slot('burden');
  const quality = slot('quality');
  const metadata: Record<string, unknown> = {
    slug,
    title: pageTitle(blocks),
    file: path.relative(process.cwd(), filePath).replace(SLUG.pathBackslash, '/'),
    link: `/library/items/materials/${slug}`,
    forms: formsOf(tags),
    quality: quality ? plain(quality).toLowerCase() : undefined,
    availability: slot('availability'),
    price: slot('price'),
    ...(burden ? normalizeWeight(plain(burden)) : {}),
    description: describe(golden),
    image: findImage(blocks),
    tags,
  };
  return Object.fromEntries(
    Object.entries(metadata).filter(([, value]) => value !== undefined),
  );
}

/**
 * Runs the material metadata generator.
 *
 * @param {object} [options] - Run settings
 * @param {string} [options.contentDir] - Content directory to read instead
 * @param {RegExp} [options.filePattern] - File pattern to match instead
 * @param {StorageAdapter} [options.storage] - Database storage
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
    name: 'Material Metadata Generator',
    contentType: 'materials',
    filePattern: options.filePattern || /\.material\.mdx$/,
    parseFile: goldenReader('material', projectMaterial),
    contentDir: options.contentDir,
    storage: options.storage,
    fileFilter: options.fileFilter,
    metadataVersion: '1.0.0',
  });
}
