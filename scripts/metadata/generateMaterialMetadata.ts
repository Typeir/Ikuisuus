/**
 * @fileoverview Material metadata generator.
 * @description Reads each `.material.mdx` page into one metadata row.
 *
 * @module scripts/metadata/generateMaterialMetadata
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-29
 */

import { createLogger } from '@/lib/logging/logger';
import { promises as fs } from 'fs';
import path from 'path';
import matter from 'gray-matter';
import { findTag, readHostTag, textAttr, type HostTag } from './slotForms';
import {
  applyAuthoredAspects,
  blankFrontmatter,
  extractAllTags,
  filePathToSlug,
  findContentImage,
  normalizeWeight,
  parseTitle,
  plain,
  runGenerator,
  runWithCli,
  type SharedData,
  type StorageAdapter,
} from '.';

const log = createLogger({ component: 'MaterialMetadataGenerator' });

/**
 * Aspect prefix that names a form.
 */
const FORM_PREFIX = 'form:';

/**
 * Lines that end the description.
 */
const BLOCK_START = /^(?:#|<|>|\||\*\*\w)/;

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
 * Reads the first paragraph inside the `<Material>` element.
 *
 * @param {string[]} lines - Body lines
 * @param {HostTag | null} tag - The opening tag
 * @returns {string | undefined} Description text
 */
function describe(lines: string[], tag: HostTag | null): string | undefined {
  const out: string[] = [];
  for (let i = tag ? tag.end + 1 : 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (!line) {
      if (out.length) break;
      continue;
    }
    if (BLOCK_START.test(line)) {
      if (out.length) break;
      continue;
    }
    out.push(plain(line));
  }
  return out.length ? out.join('\n') : undefined;
}

/**
 * Reads one slot of the element as plain text.
 *
 * @param {HostTag | null} tag - The opening tag
 * @param {string} name - Slot name
 * @returns {string | undefined} Slot text
 */
function slot(tag: HostTag | null, name: string): string | undefined {
  const value = tag ? textAttr(tag, name) : undefined;
  return value === undefined || value.trim() === '' ? undefined : value.trim();
}

/**
 * Parses material metadata from raw MDX source.
 *
 * @param {string} raw - File text with its frontmatter
 * @param {string} filePath - Path the source belongs to
 * @param {SharedData} sharedData - Shared game data
 * @returns {object | null} Metadata row, or null on a parse error
 */
export function parseMaterialSource(
  raw: string,
  filePath: string,
  sharedData: SharedData,
): object | null {
  try {
    const lines = blankFrontmatter(raw).split('\n');
    const at = findTag(lines, 'Material');
    const tag = at < 0 ? null : readHostTag(lines, at);
    const slug = filePathToSlug(filePath);
    const tags = applyAuthoredAspects(
      extractAllTags(raw, filePath, sharedData, { contentType: 'generic' }),
      matter(raw).data,
    );
    const burden = slot(tag, 'burden');
    const quality = slot(tag, 'quality');
    const metadata: Record<string, unknown> = {
      slug,
      title: parseTitle(lines.map((line) => line.trim())),
      file: path.relative(process.cwd(), filePath).replace(/\\/g, '/'),
      link: `/library/items/materials/${slug}`,
      forms: formsOf(tags),
      quality: quality ? plain(quality).toLowerCase() : undefined,
      availability: slot(tag, 'availability'),
      price: slot(tag, 'price'),
      ...(burden ? normalizeWeight(plain(burden)) : {}),
      description: describe(lines, tag),
      image: findContentImage(lines.map((line) => line.trim())) ?? undefined,
      tags,
    };
    return Object.fromEntries(
      Object.entries(metadata).filter(([, value]) => value !== undefined),
    );
  } catch (error) {
    log.warning('Error parsing material file', {
      file: filePath,
      error: (error as Error).message,
    });
    return null;
  }
}

/**
 * Parses one material MDX file.
 *
 * @param {string} filePath - Path to the file
 * @param {SharedData} sharedData - Shared game data
 * @returns {Promise<object | null>} Metadata row, or null on a parse error
 */
async function parseMaterialFile(
  filePath: string,
  sharedData: SharedData,
): Promise<object | null> {
  return parseMaterialSource(
    await fs.readFile(filePath, 'utf-8'),
    filePath,
    sharedData,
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
async function main(
  options: {
    contentDir?: string;
    filePattern?: RegExp;
    storage?: StorageAdapter;
  } = {},
): Promise<void> {
  await runGenerator({
    name: 'Material Metadata Generator',
    contentType: 'materials',
    filePattern: options.filePattern || /\.material\.mdx$/,
    parseFile: parseMaterialFile,
    processResult: (result) =>
      result === null
        ? { metadata: null, count: 0 }
        : { metadata: result, count: 1 },
    contentDir: options.contentDir,
    storage: options.storage,
    metadataVersion: '1.0.0',
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runWithCli(main).catch((error) => {
    log.error('Fatal error during material metadata generation', {
      error: (error as Error).message,
      stack: (error as Error).stack,
    });
    process.exit(1);
  });
}

export { main, parseMaterialFile };
