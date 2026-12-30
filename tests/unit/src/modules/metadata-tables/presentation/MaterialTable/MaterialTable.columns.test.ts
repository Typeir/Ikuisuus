/**
 * @fileoverview Tests for the material table columns.
 * @module tests/unit/src/modules/metadata-tables/presentation/MaterialTable/MaterialTable.columns.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-29
 */

import { buildMaterialColumns } from '@/modules/metadata-tables/presentation/MaterialTable/MaterialTable.columns';
import { describe, expect, it } from 'vitest';

const columns = buildMaterialColumns((key) => key);

/**
 * Reads the value a column gives for a row.
 *
 * @param {string} key - Column key
 * @param {Record<string, unknown>} row - Row data
 * @returns {unknown} Cell value
 */
const cell = (key: string, row: Record<string, unknown>): unknown =>
  columns.find((column) => column.key === key)?.getValue?.(row as never);

describe('buildMaterialColumns', () => {
  it('returns the columns in order', () => {
    expect(columns.map((column) => column.key)).toEqual([
      'title',
      'forms',
      'quality',
      'availability',
      'price',
      'weight',
    ]);
  });

  it('joins the forms and capitalises the first', () => {
    expect(cell('forms', { forms: ['knife', 'seed'] })).toBe('Knife, seed');
  });

  it('capitalises the quality', () => {
    expect(cell('quality', { quality: 'superior' })).toBe('Superior');
  });

  it('prints a dash for a missing value', () => {
    expect(cell('forms', { forms: [] })).toBe('—');
    expect(cell('price', {})).toBe('—');
    expect(cell('weight', {})).toBe('—');
  });
});
