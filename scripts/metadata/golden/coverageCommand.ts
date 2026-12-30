/**
 * @fileoverview Prints what the prose grammar reads in the content.
 *
 * @module scripts/metadata/golden/coverageCommand
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { promises as fs } from 'fs';
import { loadSharedData } from '../sharedData';
import { compileGolden } from './compileGolden';
import { corpusFiles, kindOfFile } from './corpus';
import {
  measureCoverage,
  type Coverage,
  type FiledRecord,
  type ShapeCount,
} from './coverage';
import { grammarVocabulary } from './vocabulary';

/** Unparsed shapes the report lists. */
const SHAPE_LIMIT = 10;

/** Most sentences a rare clause shape has. */
const RARE_LIMIT = 2;

/**
 * Writes shapes with one or more places.
 *
 * @param {readonly ShapeCount[]} shapes - Shapes
 * @param {number} places - Places to name
 * @returns {string[]} Lines
 */
function shapeLines(shapes: readonly ShapeCount[], places: number): string[] {
  return shapes.map(
    ({ shape, count, places: at }) =>
      `${String(count).padStart(6)}  ${shape}  (${at.slice(0, places).join(', ')})`,
  );
}

/**
 * Writes the report.
 *
 * @param {Coverage} coverage - Counts and shapes
 * @returns {string} Report
 */
export function formatCoverage(coverage: Coverage): string {
  const kinds = Object.entries(coverage.kinds).sort(([a], [b]) =>
    a < b ? -1 : 1,
  );
  const rare = coverage.clauses.filter(({ count }) => count <= RARE_LIMIT);
  return [
    `${'kind'.padEnd(16)}${'parsed'.padStart(8)}${'unparsed'.padStart(10)}`,
    ...kinds.map(
      ([kind, { parsed, unparsed }]) =>
        `${kind.padEnd(16)}${String(parsed).padStart(8)}${String(unparsed).padStart(10)}`,
    ),
    '',
    'Sentences per rule',
    ...Object.entries(coverage.rules)
      .sort(([, a], [, b]) => b - a)
      .map(([rule, count]) => `${String(count).padStart(6)}  ${rule}`),
    '',
    `Most common unparsed shapes with a template word or a value`,
    ...shapeLines(coverage.unparsed.slice(0, SHAPE_LIMIT), 1),
    '',
    `Clause shapes that occur ${RARE_LIMIT} times or less`,
    ...shapeLines(rare, RARE_LIMIT),
    '',
  ].join('\n');
}

/**
 * Reads the files and prints the report.
 *
 * @param {string[]} args - Files or directories; none means the whole corpus
 * @returns {Promise<void>} Resolves when the report is printed
 */
export async function run(args: string[]): Promise<void> {
  const sharedData = await loadSharedData();
  const records: FiledRecord[] = [];
  for (const file of await corpusFiles(args)) {
    const raw = await fs.readFile(file, 'utf8');
    const { record } = compileGolden(raw, file, sharedData, {
      kind: kindOfFile(file),
    });
    records.push({ file, record });
  }
  process.stdout.write(
    formatCoverage(measureCoverage(records, grammarVocabulary(sharedData))),
  );
}
