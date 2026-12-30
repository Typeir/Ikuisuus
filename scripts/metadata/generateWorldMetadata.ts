/**
 * @fileoverview Parses `.lore.mdx` files in `src/content/{locale}/world/` and
 * emits `.metadata.json` sidecars.
 *
 * @module scripts/metadata/generateWorldMetadata
 * @version 1.0.0
 * @author Typeir
 * @since 2026-07-22
 */

import { getContentFolder } from '@/lib/utils/getContentFolder';
import path from 'path';
import {
  parseDescription,
  parseFirstProseParagraph,
  runGenerator,
  type SharedData,
  type StorageAdapter,
} from '.';
import { goldenReader } from './golden/goldenFile';
import type { GoldenRecord } from './golden/types';
import { pageTitle, sourceLines } from './golden/views';
import { SLUG } from './parsingPatterns';

/**
 * Frontmatter field name → metadata key mapping.
 */
const FRONTMATTER_FIELD_MAP: Record<string, string> = {
  description: 'description',
  tags: 'tags',
  category: 'category',
  related: 'relatedSlugs',
  aliases: 'aliases',
  'knowledge-tiers': 'knowledgeTiers',
  knowledgeTiers: 'knowledgeTiers',
};

/**
 * Derives a page-level `library/world/…` link from a file path.
 *
 * @param {string} filePath - Absolute path to the lore file
 * @param {string} slug - URL-friendly identifier
 * @returns {string} Page-level link (e.g. `/library/world/the-lands-of-damocles/thule`)
 */
function deriveWorldLink(filePath: string, slug: string): string {
  const segments = filePath.replace(/\\/g, '/').split('/').filter(Boolean);
  const worldIdx = segments.lastIndexOf('world');
  let relativeSegments: string[];

  if (worldIdx !== -1) {
    relativeSegments = segments.slice(worldIdx + 1);
  } else {
    relativeSegments = [slug];
  }

  const kebabSegments = relativeSegments.map((s) =>
    s
      .replace(/\.lore\.mdx$/, '')
      .replace(/\.mdx$/, '')
      .replace(/\s+/g, '-')
      .replace(/_/g, '-')
      .toLowerCase(),
  );

  return `/library/world/${kebabSegments.join('/')}`;
}

/**
 * Derives display tags from the file's subfolder path under `world/`.
 *
 * @param {string} filePath - Absolute path to the lore file
 * @returns {string[]} Humanised folder tags
 */
function deriveWorldFolderTags(filePath: string): string[] {
  const segments = filePath.replace(/\\/g, '/').split('/').filter(Boolean);
  const worldIdx = segments.lastIndexOf('world');
  if (worldIdx === -1) return [];

  const folders = segments.slice(worldIdx + 1, -1);
  if (folders.length === 0) return ['lore'];
  return folders.map((s) => s.replace(/[-_]+/g, ' ').toLowerCase());
}

/**
 * Reads the fields the frontmatter declares, under their metadata names.
 *
 * @param {Record<string, unknown>} frontmatter - Frontmatter
 * @returns {Record<string, unknown>} Fields, the title left out
 */
function declaredFields(
  frontmatter: Record<string, unknown>,
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(frontmatter)
      .map(([key, value]) => [FRONTMATTER_FIELD_MAP[key] || key, value])
      .filter(
        ([key, value]) =>
          key !== 'title' && value !== undefined && value !== null,
      ),
  );
}

/**
 * Projects a golden record to a lore record.
 *
 * @description A page without tags or a category takes them from its folder
 *
 * @param {GoldenRecord} golden - Golden record
 * @param {string} filePath - Path of the file
 * @returns {Record<string, unknown>} Lore metadata
 */
export function projectWorld(
  { slug, frontmatter, blocks }: GoldenRecord,
  filePath: string,
): Record<string, unknown> {
  const lines = sourceLines(blocks);
  const description =
    parseDescription(lines.join('\n')) ?? parseFirstProseParagraph(lines);
  const folderTags = deriveWorldFolderTags(filePath);
  const metadata: Record<string, unknown> = {
    slug,
    title: frontmatter.title || pageTitle(blocks) || slug,
    file: path.relative(process.cwd(), filePath).replace(SLUG.pathBackslash, '/'),
    link: deriveWorldLink(filePath, slug),
    indexVersion: 1,
    ...(description ? { description } : {}),
    ...declaredFields(frontmatter),
  };
  const { tags } = metadata;
  if (folderTags.length === 0) return metadata;
  return {
    ...metadata,
    tags: Array.isArray(tags) && tags.length > 0 ? tags : folderTags,
    category: metadata.category ?? folderTags[0],
  };
}

/** Reads the golden record of a lore page and its projection. */
const readWorld = goldenReader('lore', projectWorld);

/**
 * Reads one lore file.
 *
 * @param {string} filePath - Path of the file
 * @param {SharedData} sharedData - Shared game data
 * @returns {Promise<Record<string, unknown>>} Lore metadata
 */
export async function parseWorldFile(
  filePath: string,
  sharedData: SharedData,
): Promise<Record<string, unknown>> {
  return (await readWorld(filePath, sharedData)).metadata;
}

/**
 * Main entry point for world/lore metadata generation.
 *
 * @param {object} [options] - Configuration
 * @param {string} [options.contentDir] - Override content directory
 * @param {RegExp} [options.filePattern] - Override file pattern
 * @param {StorageAdapter} [options.storage] - Optional DB storage
 * @param {string} [options.locale] - Locale code (defaults to 'en')
 * @returns {Promise<void>}
 */
export async function main(
  options: {
    contentDir?: string;
    filePattern?: RegExp;
    storage?: StorageAdapter;
    fileFilter?: string;
    locale?: string;
  } = {},
): Promise<void> {
  const locale = options.locale ?? 'en';

  const defaultContentDir =
    options.contentDir ?? path.join(getContentFolder(locale), 'world');

  await runGenerator({
    name: 'World / Lore Metadata Generator',
    contentType: 'world',
    filePattern: options.filePattern || /\.lore\.mdx$/,
    parseFile: readWorld,
    contentDir: defaultContentDir,
    storage: options.storage,
    fileFilter: options.fileFilter,
    locale,
    recursive: true,
    metadataVersion: '1.0.0',
  });
}
