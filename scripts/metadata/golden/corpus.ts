/**
 * @fileoverview Lists and reads the content files a check runs on.
 *
 * @module scripts/metadata/golden/corpus
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { promises as fs } from 'fs';
import path from 'path';

/** Directory the checks read when no file is named. */
export const CONTENT_ROOT = 'src/content/en';

/** Kind of a file whose name does not state one. */
const PLAIN_KIND = 'page';

/** Kinds a file name writes in another way. */
const FILE_KINDS: Readonly<Record<string, string>> = { sheet: 'monster' };

/**
 * Content kind a file name states.
 *
 * @param {string} file - Path of the file
 * @returns {string} Kind, `page` when the name has none
 */
export function kindOfFile(file: string): string {
  const written = path.basename(file).match(/\.(\w+)\.mdx$/)?.[1];
  return written ? (FILE_KINDS[written] ?? written) : PLAIN_KIND;
}

/**
 * Lists the MDX files of a directory and the directories in it.
 *
 * @param {string} root - Directory
 * @returns {Promise<string[]>} Paths in name order, with forward slashes
 */
async function listFiles(root: string): Promise<string[]> {
  const names = await fs.readdir(root, { recursive: true });
  return names
    .filter((name) => name.endsWith('.mdx'))
    .map((name) => path.join(root, name).replace(/\\/g, '/'))
    .sort();
}

/**
 * Files a command runs on.
 *
 * @param {readonly string[]} args - Files or directories; none means the whole corpus
 * @returns {Promise<string[]>} Paths of MDX files
 * @throws {Error} When there is none
 */
export async function corpusFiles(args: readonly string[]): Promise<string[]> {
  const named = args.length > 0 ? args : [CONTENT_ROOT];
  const lists = await Promise.all(
    named.map(async (name) =>
      (await fs.stat(name)).isDirectory() ? listFiles(name) : [name],
    ),
  );
  const files = [...new Set(lists.flat())];
  if (files.length === 0) throw new Error(`No MDX files in ${named.join(', ')}`);
  return files;
}
