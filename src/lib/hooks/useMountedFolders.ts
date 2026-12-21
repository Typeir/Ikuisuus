/**
 * @fileoverview Hook that reads which mirror folders the reader overlays on the live pages.
 * @module lib/hooks/useMountedFolders
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-07
 */

'use client';

import { type MountableFolder, QUARANTINE_FOLDER } from '@/lib/constants/content';
import { usePersistentUiSelector } from '@/lib/context/PersistentUiContext';

/** Mounts of a reader who overlays nothing. */
const NO_MOUNTS: readonly MountableFolder[] = [];

/** Mounts of a reader who lists quarantined pages. */
const QUARANTINE_MOUNTS: readonly MountableFolder[] = [QUARANTINE_FOLDER];

/**
 * Reads the mirror folders to merge into navigation and search.
 *
 * @returns {readonly MountableFolder[]} Mounted folders, the same array for the same preference
 */
export function useMountedFolders(): readonly MountableFolder[] {
  return usePersistentUiSelector((state) =>
    state.showQuarantine ? QUARANTINE_MOUNTS : NO_MOUNTS,
  );
}
