/**
 * @fileoverview Copies `.github/skills` to `.claude/skills`, where Claude Code looks for them.
 *
 * @module scripts/bootstrap/syncSkills
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-06
 */

import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Folder that holds the real skills. */
const SOURCE = '.github/skills';

/** Folder that receives the copies. */
const TARGET = '.claude/skills';

/** File in each copied skill that lists what this module put there. */
export const MANIFEST = '.copied-from-github';

/**
 * Content hash of each copied file, by path inside the skill.
 */
type Manifest = Record<string, string>;

/**
 * Hashes one file.
 *
 * @param {string} file - Absolute path.
 * @returns {string} SHA-256 in hex.
 */
function hashOf(file: string): string {
  return createHash('sha256').update(readFileSync(file)).digest('hex');
}

/**
 * Lists the files below a folder, without the manifest.
 *
 * @param {string} dir - Absolute folder path.
 * @returns {string[]} Paths relative to the folder, with forward slashes.
 */
function filesIn(dir: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => !entry.isDirectory())
    .map((entry) =>
      join(entry.parentPath, entry.name)
        .slice(dir.length + 1)
        .replaceAll(sep, '/'),
    )
    .filter((file) => file !== MANIFEST);
}

/**
 * Lists the skills in a folder.
 *
 * @param {string} dir - Absolute folder path.
 * @returns {string[]} Names of the subfolders, links included.
 */
function entriesIn(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() || entry.isSymbolicLink())
    .map((entry) => entry.name);
}

/**
 * Reads the manifest of a copied skill.
 *
 * @param {string} dir - Absolute folder path.
 * @returns {Manifest | null} Recorded hashes, or null when this module did not create the folder.
 */
function manifestOf(dir: string): Manifest | null {
  const file = join(dir, MANIFEST);
  return existsSync(file)
    ? (JSON.parse(readFileSync(file, 'utf8')) as Manifest)
    : null;
}

/**
 * True when a path exists and is a link.
 *
 * @param {string} path - Absolute path.
 * @returns {boolean} Whether the path itself is a link.
 */
function isLink(path: string): boolean {
  return lstatSync(path, { throwIfNoEntry: false })?.isSymbolicLink() ?? false;
}

/**
 * Finds files in a copy that this module neither wrote nor would write.
 *
 * @param {string} from - Absolute path of the real skill, which may be gone.
 * @param {string} to - Absolute path of the copy.
 * @param {Manifest} manifest - Hashes recorded at the last copy.
 * @returns {string[]} Paths of edited or added files.
 */
function foreignFiles(from: string, to: string, manifest: Manifest): string[] {
  return filesIn(to).filter((file) => {
    const hash = hashOf(join(to, file));
    const source = join(from, file);
    return (
      hash !== manifest[file] &&
      !(existsSync(source) && hash === hashOf(source))
    );
  });
}

/**
 * Deletes copied files, then the folders they leave empty.
 *
 * @param {string} dir - Absolute path of the copy.
 * @param {string[]} files - Paths inside the copy.
 */
function removeFiles(dir: string, files: string[]): void {
  for (const file of files) {
    rmSync(join(dir, file), { force: true });
    let folder = dirname(join(dir, file));
    while (
      folder.length >= dir.length &&
      existsSync(folder) &&
      readdirSync(folder).length === 0
    ) {
      rmdirSync(folder);
      folder = dirname(folder);
    }
  }
}

/**
 * Makes one copy match its real skill.
 *
 * @param {string} from - Absolute path of the real skill, which may be gone.
 * @param {string} to - Absolute path of the copy.
 * @returns {string | null} Why the copy was left alone, or null when it matches.
 */
function syncSkill(from: string, to: string): string | null {
  if (isLink(to)) return 'is a link';
  const manifest = existsSync(to) ? manifestOf(to) : {};
  if (existsSync(to)) {
    const foreign = foreignFiles(from, to, manifest ?? {});
    if (foreign.length > 0) {
      return manifest
        ? `has edits in ${foreign.join(', ')}`
        : 'was not created by this script';
    }
  }
  const wanted = existsSync(from) ? filesIn(from) : [];
  if (wanted.length === 0) {
    removeFiles(to, [...Object.keys(manifest ?? {}), MANIFEST]);
    return null;
  }
  const next: Manifest = {};
  for (const file of wanted) {
    const target = join(to, file);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(join(from, file), target);
    next[file] = hashOf(target);
  }
  writeFileSync(join(to, MANIFEST), `${JSON.stringify(next, null, 2)}\n`);
  removeFiles(
    to,
    Object.keys(manifest ?? {}).filter((file) => !(file in next)),
  );
  return null;
}

/**
 * Copies every skill and removes copies of skills that are gone.
 *
 * @param {string} repoRoot - Absolute path to the repository root.
 * @returns {string | null} Warning when something was left alone or failed, null on success.
 */
export function syncSkills(repoRoot: string): string | null {
  const source = join(repoRoot, SOURCE);
  const target = join(repoRoot, TARGET);
  try {
    if (isLink(dirname(target)) || isLink(target)) {
      return `${TARGET} is a link; skills not copied.`;
    }
    const skills = entriesIn(source);
    const stale = entriesIn(target).filter(
      (name) =>
        !skills.includes(name) &&
        !isLink(join(target, name)) &&
        manifestOf(join(target, name)) !== null,
    );
    const skipped = [...skills, ...stale].flatMap((name) => {
      const reason = syncSkill(join(source, name), join(target, name));
      return reason ? [`${TARGET}/${name} ${reason}`] : [];
    });
    return skipped.length > 0
      ? `Skills left alone: ${skipped.join('; ')}. Edit ${SOURCE} instead, then delete the copy.`
      : null;
  } catch (error) {
    return `Skills not copied: ${error instanceof Error ? error.message : String(error)}`;
  }
}

const invokedDirectly =
  fileURLToPath(import.meta.url) === resolve(process.argv[1] ?? '');

if (invokedDirectly) {
  const warning = syncSkills(resolve(dirname(process.argv[1]), '../..'));
  if (warning) process.stderr.write(`${warning}\n`);
}
