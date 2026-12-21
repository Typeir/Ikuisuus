/**
 * @fileoverview Directory source that overlays mirror folders on the locale tree.
 * @module lib/db/content/mountedDirectorySource
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-07
 */

import {
  isIndexFile,
  MAIN_INDEX_SLUG,
  mirrorRoot,
  type MountableFolder,
  REGEX_EXTENSION,
  stripContentSuffix,
} from '@/lib/constants/content';
import type {
  DirectoryEntry,
  DirectorySourceAdapter,
} from './directorySourceAdapter';

/**
 * Names the route an entry answers inside its folder, so two files that differ only in suffix collide.
 *
 * @param {DirectoryEntry} entry - Listed entry
 * @param {string} folderName - Name of the folder that holds the entry
 * @returns {string} Route segment, with a trailing slash for a directory
 */
function routeOf(entry: DirectoryEntry, folderName: string): string {
  if (entry.isDirectory) return `${entry.name}/`;
  if (isIndexFile(entry.name, folderName)) return MAIN_INDEX_SLUG;
  return stripContentSuffix(entry.name.replace(REGEX_EXTENSION, ''));
}

/**
 * Merges listings of the same folder, where an earlier listing wins a route.
 *
 * @param {DirectoryEntry[][]} listings - Listings in order of precedence
 * @param {string} folderName - Name of the listed folder, empty for the root
 * @returns {DirectoryEntry[]} One listing without duplicate folders or routes
 *
 * @example
 * mergeListings([[{ name: 'items', isDirectory: true }], [{ name: 'items', isDirectory: true }]], '')
 * // [{ name: 'items', isDirectory: true }]
 */
export function mergeListings(
  listings: DirectoryEntry[][],
  folderName: string,
): DirectoryEntry[] {
  const taken = new Set<string>();

  return listings.flatMap((listing) => {
    const added = listing.filter(
      (entry) => !taken.has(routeOf(entry, folderName)),
    );
    added.forEach((entry) => taken.add(routeOf(entry, folderName)));
    return added;
  });
}

/**
 * Wraps a directory source so that mirror folders read as part of the locale tree.
 *
 * @param {DirectorySourceAdapter} source - Source that holds the locale and mirror folders
 * @param {readonly MountableFolder[]} mounts - Mirror folders to overlay, highest precedence first
 * @returns {DirectorySourceAdapter} The source itself when nothing is mounted, else the merged view
 */
export function mountDirectorySource(
  source: DirectorySourceAdapter,
  mounts: readonly MountableFolder[],
): DirectorySourceAdapter {
  if (mounts.length === 0) return source;

  return {
    async listEntries(locale, relativePath) {
      const roots = [
        locale,
        ...mounts.map((folder) => mirrorRoot(folder, locale)),
      ];
      const listings = await Promise.all(
        roots.map((root) => source.listEntries(root, relativePath)),
      );
      return mergeListings(listings, relativePath.split('/').pop() ?? '');
    },
  };
}
