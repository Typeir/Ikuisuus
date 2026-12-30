/**
 * @fileoverview Column configuration builder for MaterialTable.
 * @module src/modules/metadata-tables/presentation/MaterialTable/MaterialTable.columns
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-29
 */

import { Measure } from '@/modules/library/presentation/components/Measure';
import type {
  ColumnConfig,
  MetadataRow,
} from '@/lib/components/mdx/metadataTables/metadataTable';
import { toPlainSummary } from '@/lib/utils/plainSummary';
import { capitalize } from '@/modules/metadata-tables/domain/format';

/**
 * Text a cell prints for no value.
 */
const NONE = '—';

/**
 * Builds a column of plain text that sorts and filters by its value.
 *
 * @param {string} key - Row field
 * @param {string} label - Column heading
 * @param {boolean} select - Whether the column has a select filter
 * @returns {ColumnConfig} Column config
 */
function textColumn(key: string, label: string, select: boolean): ColumnConfig {
  return {
    key,
    label,
    getValue: (row: MetadataRow) => {
      const value = row[key];
      const text = Array.isArray(value) ? value.join(', ') : value;
      return text ? capitalize(toPlainSummary(String(text))) : NONE;
    },
    sortable: true,
    ...(select ? { filterable: true, filterType: 'select' as const } : {}),
  };
}

/**
 * Builds localized column config for MaterialTable.
 *
 * @param {(key: string) => string} tColumns - Translation function for material columns.
 * @returns {ColumnConfig[]} Material table column config.
 */
export function buildMaterialColumns(
  tColumns: (key: string) => string,
): ColumnConfig[] {
  return [
    {
      key: 'title',
      label: tColumns('name'),
      getValue: (row: MetadataRow) => row.title,
      sortable: true,
    },
    textColumn('forms', tColumns('form'), true),
    textColumn('quality', tColumns('quality'), true),
    textColumn('availability', tColumns('availability'), false),
    textColumn('price', tColumns('price'), false),
    {
      key: 'weight',
      label: tColumns('burden'),
      getValue: (row: MetadataRow) => row.weight || NONE,
      render: (value: unknown) => <Measure text={String(value ?? '')} />,
      sortable: false,
    },
  ];
}
