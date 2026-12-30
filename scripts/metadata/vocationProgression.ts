/**
 * @fileoverview Reads the progression table of a vocation from its golden record.
 *
 * @module scripts/metadata/vocationProgression
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import {
  CASTING_KINDS,
  type CastingKind,
} from '@/modules/library/domain/castingTables';
import {
  buildProgression,
  parseLevels,
  parseSpecialization,
  splitList,
  type ColumnSpec,
} from '@/modules/library/domain/progression';
import { findComponents } from './golden/findBlocks';
import type { GoldenBlock } from './golden/types';
import { stripMarkdown } from './textUtils';
import { pageHeadings } from './vocationHeadings';
import { TABLE } from './vocationPatterns';

/**
 * Feature progression of a page.
 *
 * @property {Array<{ level: number, name: string }>} features - Features by level
 * @property {boolean} hasSpellSlots - Whether the vocation casts
 * @property {string[]} headers - Column headers
 */
export interface ProgressionReading {
  features: Array<{ level: number; name: string }>;
  hasSpellSlots: boolean;
  headers: string[];
}

/** Progression of a page without a table. */
const NO_PROGRESSION: ProgressionReading = {
  features: [],
  hasSpellSlots: false,
  headers: [],
};

/**
 * Reduces markdown to the words it prints.
 *
 * @param {string} text - Markdown
 * @returns {string} Text without links and emphasis
 */
function plainName(text: string): string {
  return stripMarkdown(text.replace(TABLE.markdownLink, '$1'));
}

/**
 * Text of an attribute.
 *
 * @param {GoldenBlock} block - Block
 * @param {string} name - Attribute name
 * @returns {string | undefined} Text, or undefined when it is absent or a flag
 */
function attribute(block: GoldenBlock, name: string): string | undefined {
  const value = block.attributes[name];
  return typeof value === 'string' ? value : undefined;
}

/**
 * Reads one column.
 *
 * @param {GoldenBlock} column - Column block
 * @returns {ColumnSpec<string>} Column of the progression table
 */
function readColumn(column: GoldenBlock): ColumnSpec<string> {
  const label = plainName(attribute(column, 'label') ?? '');
  const values = attribute(column, 'values');
  if (values !== undefined) return { label, values: splitList(values) };
  return {
    label,
    entries: findComponents(column.blocks, 'Row').map((row) => ({
      at: Number.parseInt(attribute(row, 'at') ?? '', 10) || undefined,
      value: plainName(row.prose.map(({ text }) => text).join(' ')),
      unique: row.attributes.unique !== undefined &&
        row.attributes.unique !== 'false',
    })),
  };
}

/**
 * Reads the progression table of a page.
 *
 * @param {readonly GoldenBlock[]} blocks - Blocks of the page
 * @returns {ProgressionReading} Features, headers and whether the vocation casts
 */
export function readProgression(
  blocks: readonly GoldenBlock[],
): ProgressionReading {
  const [progression] = findComponents(blocks, 'Progression');
  if (!progression) return NO_PROGRESSION;
  const kind = attribute(progression, 'casting')?.trim().toLowerCase();
  const casting: CastingKind | undefined = CASTING_KINDS.find(
    (candidate) => candidate === kind,
  );
  const levels = Number(attribute(progression, 'levels'));
  const table = buildProgression<string>({
    casting,
    feats: parseLevels(attribute(progression, 'feats')),
    specialization: parseSpecialization(
      attribute(progression, 'specialization'),
    ),
    headings: pageHeadings(blocks).flatMap(({ level, name }) =>
      level ? [{ level, name: plainName(name) }] : [],
    ),
    columns: findComponents(progression.blocks, 'Column').map(readColumn),
    levels: Number.isInteger(levels) && levels > 0 ? levels : undefined,
  });
  return {
    features: table.rows.flatMap(({ level, features }) =>
      features.map(({ value }) => ({ level, name: String(value) })),
    ),
    hasSpellSlots: casting !== undefined,
    headers: ['Level', 'Tier Bonus', 'Features', ...table.columns],
  };
}
