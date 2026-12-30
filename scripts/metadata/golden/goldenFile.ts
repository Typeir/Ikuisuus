/**
 * @fileoverview Reads one content file and projects its golden record.
 *
 * @module scripts/metadata/golden/goldenFile
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { inlineReusables } from '@/lib/content/reusable/inlineReusables';
import { loadReusables } from '@/lib/content/reusable/resolveReusableSource';
import { promises as fs } from 'fs';
import type { SharedData } from '../sharedData';
import { readGolden } from './compileGolden';
import type { GoldenRecord } from './types';

/**
 * Turns a golden record into the record of its kind.
 */
export type Projection<T> = (
  golden: GoldenRecord,
  filePath: string,
  sharedData: SharedData,
) => T;

/**
 * Golden record of a file with its projection.
 *
 * @property {GoldenRecord} golden - Golden record
 * @property {T} metadata - Record of the kind
 * @property {{ source: string; code: string }} page - Compiled page and the source it stands for
 */
export interface GoldenOutput<T> {
  golden: GoldenRecord;
  metadata: T;
  page: { source: string; code: string };
}

/**
 * Builds the file reader of a kind.
 *
 * @param {string} kind - Content kind
 * @param {Projection<T>} project - Projection
 * @returns {(filePath: string, sharedData: SharedData) => Promise<GoldenOutput<T>>} Reader
 */
export function goldenReader<T>(
  kind: string,
  project: Projection<T>,
): (filePath: string, sharedData: SharedData) => Promise<GoldenOutput<T>> {
  return async (filePath, sharedData) => {
    const raw = await fs.readFile(filePath, 'utf8');
    const reusables = await loadReusables();
    const { record, code } = readGolden(raw, filePath, sharedData, {
      kind,
      reusables,
    });
    return {
      golden: record,
      metadata: project(record, filePath, sharedData),
      page: { source: inlineReusables(raw, reusables), code },
    };
  };
}
