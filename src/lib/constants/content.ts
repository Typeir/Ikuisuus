/**
 * @fileoverview File extension constants, regex patterns, and folder name enums for content processing.
 * @module lib/constants/content
 * @author Typeir
 * @version 2.0.0
 * @since 2026-01-17
 */
/** Markdown file extension constant */
export const FILE_EXT_MD = '.md';
/** MDX file extension constant */
export const FILE_EXT_MDX = '.mdx';

/** Precompiled regex matching .md or .mdx extensions */
export const REGEX_EXTENSION = /\.(md|mdx)$/;
/** Precompiled regex matching .sheet suffix */
export const REGEX_SHEET_SUFFIX = /\.sheet$/;

/**
 * All recognized content-type suffixes following the double-extension convention.
 */
export const CONTENT_SUFFIXES = [
  '.sheet',
  '.specialization',
  '.list',
  '.heirloom',
  '.trinket',
  '.material',
  '.bloodline',
  '.lore',
  '.spell',
  '.feat',
  '.tool',
  '.rule',
  '.boon',
  '.vocation',
] as const;

/** Regex matching any content-type suffix, derived from {@link CONTENT_SUFFIXES}. */
export const REGEX_CONTENT_SUFFIX = new RegExp(
  `\\.(${CONTENT_SUFFIXES.map((suffix) => suffix.slice(1)).join('|')})$`,
);

/** Slug of the index file that stands for its containing folder */
export const MAIN_INDEX_SLUG = 'main';

/** Filename of the index file that stands for its containing folder */
export const MAIN_INDEX_FILE = `${MAIN_INDEX_SLUG}${FILE_EXT_MDX}`;

/** Route segment under which all library content is served */
export const LIBRARY_SEGMENT = 'library';

/**
 * Whether a filename is the generic folder index, in either markdown extension.
 *
 * @param {string} fileName - Filename including extension
 * @returns {boolean} True for `main.mdx` and `main.md`
 *
 * @example
 * isMainIndexFile('main.mdx')  // true
 * isMainIndexFile('main.md')   // true
 * isMainIndexFile('bane.mdx')  // false
 */
export function isMainIndexFile(fileName: string): boolean {
  return fileName === MAIN_INDEX_FILE || fileName === `${MAIN_INDEX_SLUG}.md`;
}

/**
 * True when the file stem equals its containing folder name.
 *
 * @param {string} fileName - Filename including extension
 * @param {string} folderName - Name of the containing folder
 * @returns {boolean} True when the stem equals the folder name
 */
export function isNamedIndexFile(
  fileName: string,
  folderName: string,
): boolean {
  if (!folderName) return false;
  const stem = stripContentSuffix(fileName.replace(REGEX_EXTENSION, ''));
  return stem === folderName;
}

/**
 * True for a folder-named index or `main`.
 *
 * @param {string} fileName - Filename including extension
 * @param {string} folderName - Name of the containing folder
 * @returns {boolean} True for a folder-named index or `main`
 */
export function isIndexFile(fileName: string, folderName: string): boolean {
  return isNamedIndexFile(fileName, folderName) || isMainIndexFile(fileName);
}

/**
 * Picks the folder index, preferring the folder-named file over `main`.
 *
 * @param {string[]} fileNames - Filenames within the folder
 * @param {string} folderName - Name of the containing folder
 * @returns {string | undefined} The index filename, or undefined when absent
 */
export function resolveIndexFile(
  fileNames: string[],
  folderName: string,
): string | undefined {
  return (
    fileNames.find((name) => isNamedIndexFile(name, folderName)) ??
    fileNames.find((name) => isMainIndexFile(name))
  );
}

/**
 * True when a route is the index of the folder directly above it
 *
 * @param {string} folderPath - Folder route, slash-separated, no locale
 * @param {string} childPath - Candidate child route
 * @returns {boolean} True for `spells/main` under `spells` and
 * `vocations/paladin/paladin` under `vocations/paladin`
 *
 * @example
 * isIndexRoute('vocations/paladin', 'vocations/paladin/paladin') // true
 * isIndexRoute('vocations/paladin', 'vocations/paladin/spells')  // false
 */
export function isIndexRoute(folderPath: string, childPath: string): boolean {
  const folder = folderPath.split('/').filter(Boolean);
  const child = childPath.split('/').filter(Boolean);
  if (child.length !== folder.length + 1) return false;
  if (!folder.every((segment, index) => segment === child[index])) return false;
  const leaf = child[child.length - 1];
  return leaf === MAIN_INDEX_SLUG || leaf === folder[folder.length - 1];
}

/**
 * Strips any recognized content-type suffix from a slug or filename stem.
 *
 * @param {string} slug - Slug or filename stem that may contain a content suffix
 * @returns {string} Clean slug with content suffix removed
 *
 * @example
 * stripContentSuffix('blackbone-crusher.heirloom') // 'blackbone-crusher'
 * stripContentSuffix('ancient-red-dragon.sheet')   // 'ancient-red-dragon'
 * stripContentSuffix('fireball')                    // 'fireball'
 */
export function stripContentSuffix(slug: string): string {
  return slug.replace(REGEX_CONTENT_SUFFIX, '');
}

/**
 * Content-repo folder that mirrors the locale folders for pages held out of navigation.
 */
export const QUARANTINE_FOLDER = 'quarantine';

/** Mirror folders a reader can overlay on the locale tree. */
export const MOUNTABLE_FOLDERS = [QUARANTINE_FOLDER] as const;

/** Name of a mirror folder that can be overlaid on the locale tree. */
export type MountableFolder = (typeof MOUNTABLE_FOLDERS)[number];

/**
 * Whether a value names a folder that can be overlaid on the locale tree.
 *
 * @param {string} value - Candidate folder name
 * @returns {value is MountableFolder} True for a member of {@link MOUNTABLE_FOLDERS}
 */
export function isMountableFolder(value: string): value is MountableFolder {
  return MOUNTABLE_FOLDERS.some((folder) => folder === value);
}

/**
 * Root of a locale inside a mirror folder, in the shape content sources take as a locale.
 *
 * @param {MountableFolder} folder - Mirror folder
 * @param {string} locale - Content locale
 * @returns {string} Slash-separated root, e.g. `quarantine/en`
 */
export function mirrorRoot(folder: MountableFolder, locale: string): string {
  return `${folder}/${locale}`;
}

/**
 * Root of a locale's quarantine mirror, in the shape content sources take as a locale.
 *
 * @param {string} locale - Content locale
 * @returns {string} Slash-separated root, e.g. `quarantine/en`
 * @example
 * quarantineRoot('en') // 'quarantine/en'
 */
export function quarantineRoot(locale: string): string {
  return mirrorRoot(QUARANTINE_FOLDER, locale);
}

/**
 * Patterns for entries to ignore during directory traversal.
 */
export const IGNORED_FOLDERS: RegExp[] = [
  /^\./,
  /^node_modules$/,
];

/**
 * Supported markdown file extensions.
 */
export enum FileExtension {
  MD = '.md',
  MDX = '.mdx',
}

/**
 * Common regex patterns for filename processing.
 */
export const RegexPatterns = {
  Extension: /\.(md|mdx)$/,
  SheetSuffix: REGEX_SHEET_SUFFIX,
  ContentSuffix: REGEX_CONTENT_SUFFIX,
};

/** Standard folder names used in content processing. */
export enum FolderName {
  Src = 'src',
  Content = 'content',
}
