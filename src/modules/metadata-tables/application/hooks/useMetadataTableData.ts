/**
 * @fileoverview Metadata Table Data Hook
 * @description Generic hook for locale-aware metadata table API loading.
 *
 * @module modules/metadata-tables/application/hooks/useMetadataTableData
 * @author Typeir
 * @version 2.0.0
 * @since 2026-03-23
 */

import { logger } from '@/lib/logging/logger';
import useSWR from 'swr';

/**
 * Metadata table hook state.
 *
 * @template T
 * @interface MetadataTableDataState
 * @property {T[]} data - Loaded metadata rows
 * @property {boolean} loading - Loading state flag
 * @property {string | null} error - Error message when loading fails
 */
export interface MetadataTableDataState<T> {
  data: T[];
  loading: boolean;
  error: string | null;
}

const log = logger.child({ module: 'useMetadataTableData' });

/**
 * Loads locale-specific metadata rows using a supplied service fetcher.
 *
 * @template T
 * @param {(locale: string) => Promise<T[]>} fetchRows - Metadata service fetcher
 * @param {string} locale - Current locale
 * @param {string} entityName - Entity name for logs
 * @returns {MetadataTableDataState<T>} Metadata loading state
 */
export function useMetadataTableData<T>(
  fetchRows: (locale: string) => Promise<T[]>,
  locale: string,
  entityName: string,
): MetadataTableDataState<T> {
  const {
    data,
    isLoading,
    error: swrError,
  } = useSWR<T[], Error>([entityName, locale], () => fetchRows(locale), {
    onSuccess: (result) => {
      log.debug(`Loaded ${entityName}`, { count: result.length, locale });
    },
    onError: (err) => {
      log.error(`Failed to load ${entityName}`, {
        error: err instanceof Error ? err.message : String(err),
        locale,
      });
    },
  });

  return {
    data: data ?? [],
    loading: isLoading,
    error: swrError ? swrError.message : null,
  };
}
