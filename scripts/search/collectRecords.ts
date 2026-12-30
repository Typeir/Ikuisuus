/**
 * @fileoverview Collects search index records for a locale.
 * @description Walks content directories for the 9 searchable content types,
 * extracts prose from MDX files
 *
 * @module scripts/search/collectRecords
 * @version 1.1.0
 * @author Typeir
 * @since 2026-07-22
 */

import {
  mirrorRoot,
  MOUNTABLE_FOLDERS,
  stripContentSuffix,
} from '@/lib/constants/content';
import { getContentFolder } from '@/lib/utils/getContentFolder';
import { CONTENT_SUBDIR } from '@/modules/search/domain/contentTypes';
import { localizeLink } from '@/modules/search/domain/localizeLink';
import {
  LIVE_ROOT,
  ROOT_FILTER,
  type SearchRoot,
} from '@/modules/search/domain/rootFilter';
import { getMatchingFiles } from '@/lib/utils/getMatchingFiles';
import { promises as fs } from 'fs';
import path from 'path';
import { getMetaSubdir } from '../metadata/generatorUtils';
import { extractProse } from './extractProse';
import {
  assignAspectFilters,
  metadataToFilters,
  metadataToMeta,
} from './recordFilters';

/** File patterns per content type for identifying source MDX files. */
const TYPE_PATTERNS: Record<string, RegExp> = {
  monsters: /\.sheet\.mdx$/,
  heirlooms: /\.heirloom\.mdx$/,
  spells: /\.mdx$/,
  trinkets: /\.trinket\.mdx$/,
  materials: /\.material\.mdx$/,
  bloodlines: /\.bloodline\.mdx$/,
  vocations: /\.vocation\.mdx$/,
  specializations: /\.specialization\.mdx$/,
  feats: /\.mdx$/,
  world: /\.lore\.mdx$/,
  rules: /\.mdx$/,
};

/** Exclusion patterns applied after the suffix match (per-type special cases). */
const TYPE_EXCLUSIONS: Record<string, RegExp[]> = {
  feats: [/\/fighting-styles\//, /main\.mdx$/],
  spells: [/\/spell-lists\//],
  world: [],
  monsters: [],
  heirlooms: [],
  trinkets: [],
  materials: [],
  bloodlines: [],
  vocations: [],
  specializations: [],
  rules: [],
};

/**
 * Shape of a record ready for Pagefind `addCustomRecord`.
 *
 * @interface IndexRecord
 * @property {string} url - Page-level URL with locale prefix
 * @property {string} content - Full plain-text prose
 * @property {string} language - ISO 639-1 locale code
 * @property {Record<string, string>} meta - Display metadata
 * @property {Record<string, string[]>} filters - Facet filters
 */
export interface IndexRecord {
  url: string;
  content: string;
  language: string;
  meta: Record<string, string>;
  filters: Record<string, string[]>;
}

/**
 * Strips the extension and content-type suffix to derive the slug.
 *
 * @param {string} fileName - Base filename (e.g. `aboleth.sheet.mdx`)
 * @returns {string} Sluggified name (e.g. `aboleth`)
 */
function deriveSlug(fileName: string): string {
  return stripContentSuffix(fileName.replace(/\.(md|mdx)$/, ''));
}

/**
 * Converts a folder slug (kebab or snake case) into a display title.
 *
 * @param {string} folderName - Raw directory name (e.g. `the-long-road`)
 * @returns {string} Humanised Title Case string (e.g. `The Long Road`)
 */
function humanizeFolderName(folderName: string): string {
  return folderName
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Derives a display title for a record
 *
 * @param {string} filePath - Absolute path to the source MDX file
 * @param {string} raw - Page source, whose first heading names a page without a sidecar
 * @param {Record<string, unknown> | null} sidecar - Parsed metadata sidecar
 * @returns {string} Display title
 */
function deriveTitle(
  filePath: string,
  raw: string,
  sidecar: Record<string, unknown> | null,
): string {
  const sidecarTitle = sidecar?.title;
  if (typeof sidecarTitle === 'string' && sidecarTitle.trim()) {
    return sidecarTitle;
  }

  const slug = deriveSlug(path.basename(filePath));
  if (!slug || slug.toLowerCase() === 'main') {
    return humanizeFolderName(path.basename(path.dirname(filePath)));
  }

  return raw.match(/^#\s+(.+)$/m)?.[1].trim() ?? slug;
}

/**
 * Derives a page-level URL path from a file's place under its root.
 *
 * @param {string} filePath - Absolute path to the MDX file
 * @param {string} contentRoot - Locale folder that holds the file, live or mirrored
 * @param {string} locale - Locale code
 * @returns {string} URL path (e.g. `/en/library/monsters/aboleth`)
 */
function deriveUrl(
  filePath: string,
  contentRoot: string,
  locale: string,
): string {
  const relative = path.relative(contentRoot, filePath).replace(/\\/g, '/');
  return `/${locale}/library/${deriveSlug(relative)}`;
}

/**
 * Recursively scans a directory for MDX files matching the type pattern,
 * excluding files that match any exclusion pattern.
 *
 * @param {string} dir - Directory to scan
 * @param {RegExp} pattern - File matching regex
 * @param {RegExp[]} exclusions - Exclusion regex patterns
 * @returns {Promise<string[]>} Absolute file paths
 */
async function scanDir(
  dir: string,
  pattern: RegExp,
  exclusions: RegExp[],
): Promise<string[]> {
  const files = await getMatchingFiles(dir, pattern, true);
  return files.filter(
    (filePath) =>
      !exclusions.some((ex) => ex.test(filePath.replace(/\\/g, '/'))),
  );
}

/**
 * Candidate sidecar paths for a source file, highest priority first.
 *
 * @param {string} filePath - Absolute path to the source MDX file
 * @param {string} contentType - Content type key
 * @param {string} locale - Locale code
 * @returns {string[]} Absolute candidate paths, highest priority first
 */
function sidecarCandidates(
  filePath: string,
  contentType: string,
  locale: string,
): string[] {
  const sourceAdjacent: string[] = [];

  if (contentType === 'vocations') {
    const dir = path.dirname(filePath);
    sourceAdjacent.push(path.join(dir, `${path.basename(dir)}.metadata.json`));
  } else if (
    contentType === 'rules' &&
    path.basename(filePath).toLowerCase() === 'main.mdx'
  ) {
    const dir = path.dirname(filePath);
    sourceAdjacent.push(path.join(dir, `${path.basename(dir)}.metadata.json`));
  } else if (contentType === 'world') {
    sourceAdjacent.push(filePath.replace(/\.mdx$/, '.metadata.json'));
    sourceAdjacent.push(filePath.replace(/\.lore\.mdx$/, '.metadata.json'));
  } else {
    const pattern = TYPE_PATTERNS[contentType];
    if (pattern) {
      sourceAdjacent.push(filePath.replace(pattern, '.metadata.json'));
    }
  }

  const candidates: string[] = [];
  for (const sidecarPath of sourceAdjacent) {
    candidates.push(
      path.join(
        process.cwd(),
        '.meta',
        locale,
        getMetaSubdir(contentType),
        path.basename(sidecarPath),
      ),
    );
  }
  candidates.push(...sourceAdjacent);
  return candidates;
}

/**
 * Reads the metadata sidecar for a source file, if any exists.
 *
 * @param {string} filePath - Absolute path to the source MDX file
 * @param {string} contentType - Content type key
 * @param {string} locale - Locale code
 * @returns {Promise<Record<string, unknown> | Record<string, unknown>[] | null>} Parsed metadata or null
 */
async function readSidecar(
  filePath: string,
  contentType: string,
  locale: string,
): Promise<Record<string, unknown> | Record<string, unknown>[] | null> {
  for (const candidate of sidecarCandidates(filePath, contentType, locale)) {
    try {
      const raw = await fs.readFile(candidate, 'utf-8');
      return JSON.parse(raw);
    } catch {}
  }
  return null;
}

/**
 * Collects the records of one root across all content types.
 *
 * @param {string} contentRoot - Absolute locale folder, live or mirrored
 * @param {string} locale - Locale code (e.g. 'en')
 * @param {SearchRoot} root - Root every record is filtered by
 * @returns {Promise<IndexRecord[]>} Records of the root
 */
async function collectRoot(
  contentRoot: string,
  locale: string,
  root: SearchRoot,
): Promise<IndexRecord[]> {
  const allRecords: IndexRecord[] = [];

  for (const [contentType, relativeDir] of Object.entries(CONTENT_SUBDIR)) {
    const dirPath = path.join(contentRoot, relativeDir);
    const pattern = TYPE_PATTERNS[contentType];
    const exclusions = TYPE_EXCLUSIONS[contentType] ?? [];

    if (!pattern) continue;

    const stat = await fs.stat(dirPath).catch(() => null);
    if (!stat?.isDirectory()) continue;

    const files = await scanDir(dirPath, pattern, exclusions);

    for (const filePath of files) {
      const raw = await fs.readFile(filePath, 'utf-8').catch(() => '');
      if (!raw.trim()) continue;

      const prose = extractProse(raw);
      const parsed = await readSidecar(filePath, contentType, locale);

      /**
       * Stat variants of a monster sidecar, whose tags are joined into the
       * filters below.
       */
      const variants = Array.isArray(parsed)
        ? parsed.filter(
            (v): v is Record<string, unknown> =>
              typeof v === 'object' && v !== null,
          )
        : null;
      const fileSlug = deriveSlug(path.basename(filePath));
      const sidecar = variants
        ? (variants.find((v) => v.slug === fileSlug) ?? variants[0] ?? null)
        : (parsed as Record<string, unknown> | null);

      const url = sidecar?.link
        ? localizeLink(sidecar.link as string, locale)
        : deriveUrl(filePath, contentRoot, locale);
      const title = deriveTitle(filePath, raw, sidecar);

      const meta: Record<string, string> = { title, type: contentType };
      const filters: Record<string, string[]> = { type: [contentType] };

      if (sidecar) {
        Object.assign(meta, metadataToMeta(sidecar));
        Object.assign(filters, metadataToFilters(sidecar, contentType));
      }

      if (variants && variants.length > 1) {
        for (const variant of variants) {
          assignAspectFilters(variant.tags, filters);
        }
      }

      filters[ROOT_FILTER] = [root];

      allRecords.push({
        url,
        content: prose,
        language: locale,
        meta,
        filters,
      });
    }
  }

  return allRecords;
}

/**
 * Collects all index records for a given locale, live pages first.
 *
 * @remarks A mirrored page is left out when a live page answers its URL.
 *
 * @param {string} locale - Locale code (e.g. 'en')
 * @returns {Promise<IndexRecord[]>} Flattened array of records ready for Pagefind
 */
export async function collectRecords(locale: string): Promise<IndexRecord[]> {
  const records = await collectRoot(getContentFolder(locale), locale, LIVE_ROOT);

  for (const folder of MOUNTABLE_FOLDERS) {
    const taken = new Set(records.map((record) => record.url));
    const mirrored = await collectRoot(
      getContentFolder(mirrorRoot(folder, locale)),
      locale,
      folder,
    );
    records.push(...mirrored.filter((record) => !taken.has(record.url)));
  }

  return records;
}
