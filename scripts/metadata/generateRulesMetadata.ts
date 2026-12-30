/**
 * @fileoverview Rules Metadata Generator
 * @description Parses `.mdx` files in `src/content/{locale}/rules/` and emits
 * `.metadata.json` sidecars with slug, title
 *
 * @module scripts/metadata/generateRulesMetadata
 * @version 1.0.0
 * @author Typeir
 * @since 2026-07-22
 */

import { stripContentSuffix } from '@/lib/constants/content';
import path from 'path';
import {
  filePathToSlug,
  getMetaSubdir,
  parseDescription,
  parseFirstProseParagraph,
  runGenerator,
  type StorageAdapter,
} from '.';
import { goldenReader } from './golden/goldenFile';
import type { GoldenRecord } from './golden/types';
import { pageTitle, sourceLines } from './golden/views';
import { SLUG } from './parsingPatterns';

/** Content subdirectory path segments relative to the project root for `en`. */
const RULES_DIR_SEGMENTS = ['src', 'content', 'en', 'rules'];

/**
 * Whether a rules file is a section hub (`main.mdx`).
 *
 * @param {string} filePath - Absolute path to the rules file
 * @returns {boolean} True for `main.mdx` files
 */
function isSectionHub(filePath: string): boolean {
  return path.basename(filePath).toLowerCase() === 'main.mdx';
}

/**
 * Derives the page-level library link from a file path.
 *
 * @param {string} filePath - Absolute path to the rules file
 * @param {string} slug - URL-friendly identifier
 * @returns {string} `/library/<content path>` of the page; `/library/rules/<slug>` when the path has no content root
 *
 * @example
 * deriveRulesLink('/repo/src/content/en/items/tools/alchemy.tool.mdx', 'alchemy');
 * // '/library/items/tools/alchemy'
 */
export function deriveRulesLink(filePath: string, slug: string): string {
  const segments = filePath.replace(/\\/g, '/').split('/').filter(Boolean);
  const contentIdx = segments.lastIndexOf('content');
  const rulesIdx = segments.lastIndexOf('rules');
  const relativeSegments =
    contentIdx !== -1 && contentIdx + 2 < segments.length
      ? segments.slice(contentIdx + 2)
      : rulesIdx !== -1
        ? segments.slice(rulesIdx)
        : ['rules', slug];

  const kebabSegments = relativeSegments
    .map((s) =>
      stripContentSuffix(s.replace(/\.mdx$/, ''))
        .replace(/\s+/g, '-')
        .replace(/_/g, '-')
        .toLowerCase(),
    )
    .filter((s) => s !== 'main');

  return `/library/${kebabSegments.join('/')}`;
}

/**
 * Derives display tags from the file's subfolder path.
 *
 * @description Under `rules/` the first folder is the chapter the page belongs
 * to
 *
 * @param {string} filePath - Absolute path to the rules file
 * @returns {string[]} Humanised folder tags, most specific group first when the
 * file lives outside `rules/`
 */
function deriveRulesFolderTags(filePath: string): string[] {
  const segments = filePath.replace(/\\/g, '/').split('/').filter(Boolean);
  const humanise = (s: string) => s.replace(/[-_]+/g, ' ').toLowerCase();
  const rulesIdx = segments.lastIndexOf('rules');

  if (rulesIdx === -1) {
    const contentIdx = segments.lastIndexOf('content');
    if (contentIdx === -1) return [];
    const folders = segments.slice(contentIdx + 2, -1);
    return folders.length === 0 ? [] : folders.reverse().map(humanise);
  }

  const folders = segments.slice(rulesIdx + 1, -1);
  if (folders.length === 0) return ['rules'];
  return folders.map(humanise);
}

/**
 * Projects a golden record to a rules record.
 *
 * @param {GoldenRecord} golden - Golden record
 * @param {string} filePath - Path of the file
 * @returns {Record<string, unknown>} Rules metadata
 */
export function projectRule(
  { frontmatter, blocks }: GoldenRecord,
  filePath: string,
): Record<string, unknown> {
  const lines = sourceLines(blocks);
  const slug = isSectionHub(filePath)
    ? path.basename(path.dirname(filePath))
    : filePathToSlug(filePath);
  const slugTitle = slug
    .replace(SLUG.hyphensUnderscores, ' ')
    .replace(SLUG.titleCase, (letter) => letter.toUpperCase());
  const description =
    frontmatter.description ||
    parseDescription(lines.join('\n')) ||
    parseFirstProseParagraph(lines);
  const folderTags = deriveRulesFolderTags(filePath);
  const declared = frontmatter.tags;
  const tags =
    Array.isArray(declared) && declared.length > 0 ? declared : folderTags;

  return {
    slug,
    title: frontmatter.title || pageTitle(blocks) || slugTitle,
    file: path.relative(process.cwd(), filePath).replace(SLUG.pathBackslash, '/'),
    link: deriveRulesLink(filePath, slug),
    indexVersion: 1,
    ...(description ? { description } : {}),
    ...(tags.length > 0 ? { tags } : {}),
    ...(folderTags.length > 0 ? { category: folderTags[0] } : {}),
  };
}

/**
 * Resolves the sidecar output path for a rules file.
 *
 * @param {string} sourceFilePath - Original MDX file path
 * @param {string} contentType - Content type key
 * @param {string} backend - 'pg' or 'fs'
 * @param {string} locale - Locale code
 * @returns {string} Absolute output path
 */
function resolveRulesOutputPath(
  sourceFilePath: string,
  contentType: string,
  locale: string,
): string {
  const baseName = isSectionHub(sourceFilePath)
    ? `${path.basename(path.dirname(sourceFilePath))}.metadata.json`
    : path.basename(sourceFilePath).replace(/\.mdx$/, '.metadata.json');

  return path.join(
    process.cwd(),
    '.meta',
    locale,
    getMetaSubdir(contentType),
    baseName,
  );
}

/**
 * Main entry point for rules metadata generation.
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
    options.contentDir ?? path.resolve(process.cwd(), ...RULES_DIR_SEGMENTS);

  await runGenerator({
    name: 'Rules Metadata Generator',
    contentType: 'rules',
    filePattern: options.filePattern || /\.mdx$/,
    parseFile: goldenReader('rule', projectRule),
    contentDir: defaultContentDir,
    storage: options.storage,
    fileFilter: options.fileFilter,
    locale,
    recursive: true,
    resolveOutputPath: resolveRulesOutputPath,
    metadataVersion: '1.0.1',
  });
}
