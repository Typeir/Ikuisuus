/**
 * @fileoverview Writes golden records beside the metadata records.
 *
 * @module scripts/metadata/golden/sidecar
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { safeWriteFile } from '../fileUtils';
import type { GoldenOutput } from './goldenFile';

/**
 * Whether a parse result carries its golden record.
 *
 * @param {unknown} result - Parse result
 * @returns {boolean} True for a golden output
 */
export function isGoldenOutput(
  result: unknown,
): result is GoldenOutput<unknown> {
  return (
    typeof result === 'object' &&
    result !== null &&
    'golden' in result &&
    'metadata' in result
  );
}

/**
 * Writes a golden record beside its metadata file.
 *
 * @param {string} metadataPath - Path of the `.metadata.json` file
 * @param {unknown} golden - Golden record
 * @returns {Promise<void>} Resolves when the file is written
 * @throws {Error} When the file cannot be written
 */
export async function writeGolden(
  metadataPath: string,
  golden: unknown,
): Promise<void> {
  const target = metadataPath.replace(/\.metadata\.json$/, '.golden.json');
  if (!(await safeWriteFile(target, JSON.stringify(golden, null, 2)))) {
    throw new Error(`Failed to write golden file: ${target}`);
  }
}
