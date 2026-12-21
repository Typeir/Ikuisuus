/**
 * @fileoverview Search results page at `/{locale}/search?q=...`.
 *
 * @module app/[locale]/search/page
 * @version 1.0.0
 * @author Typeir
 * @since 2026-07-22
 */

'use client';

import { useSearch } from '@/modules/search/application/useSearch';
import {
  aspectsToFilters,
  filtersToAspects,
  hasFilters,
} from '@/modules/search/domain/aspectFilters';
import { SearchAspectFilters } from '@/modules/search/presentation/AspectFilters/SearchAspectFilters';
import { SearchBar } from '@/modules/search/presentation/SearchBar/SearchBar';
import { SearchResultList } from '@/modules/search/presentation/SearchResultList/SearchResultList';
import cn from '@/lib/utils/classNameMerge';
import { useTranslations } from 'next-intl';
import { useParams, useSearchParams } from 'next/navigation';
import type { JSX } from 'react';
import { Suspense, useMemo } from 'react';
import styles from './page.module.scss';

/**
 * Inner search page component.
 *
 * @returns {JSX.Element} The search results page
 */
function SearchPageInner(): JSX.Element {
  const params = useParams();
  const searchParams = useSearchParams();
  const locale = (params?.locale as string) || 'en';
  const q = searchParams.get('q') || '';
  const t = useTranslations('search');

  /**
   * Aspects from repeated `?aspect=damage:fire` params, as aspect pills link
   * here.
   */
  const aspectKey = searchParams.getAll('aspect').join('\u0000');
  const filters = useMemo(() => aspectsToFilters(aspectKey ? aspectKey.split('\u0000') : []), [
    aspectKey,
  ]);
  const activeAspects = filtersToAspects(filters);
  const filtering = hasFilters(filters);

  const { results, total, loading, error, hasMore, loadMore } = useSearch(
    q,
    locale,
    300,
    filters,
  );

  const hasQuery = q.length >= 2 || filtering;

  return (
    <div className={cn(styles.page, 'prose')}>
      <h1 className={styles.title}>
        {hasQuery ? (
          <>
            {q ? (
              <>
                {t('resultsFor')}{' '}
                <span className={styles.resultQueryHighlight}>
                  &ldquo;{q}&rdquo;
                </span>{' '}
              </>
            ) : (
              <>{t('results')} </>
            )}
            <span className={cn(styles.smallText, styles.resultTextSecondary)}>
              ({total} {t('found')})
            </span>
          </>
        ) : (
          t('ariaLabel')
        )}
      </h1>

      <section className={cn('not-prose', styles.searchSection)}>
        <SearchBar variant='hero' defaultQuery={q} />
      </section>

      <div className='not-prose'>
        <SearchAspectFilters query={q} active={activeAspects} />
      </div>

      {loading && (
        <p
          className={cn(
            styles.note,
            styles.smallText,
            styles.statusPad,
            styles.resultTextSecondary,
          )}>
          {t('searching')}
        </p>
      )}

      {error && (
        <p className={cn(styles.smallText, styles.statusPad, styles.resultError)}>
          {t('unavailable')}
        </p>
      )}

      {!loading && !error && hasQuery && results.length === 0 && (
        <p
          className={cn(
            styles.note,
            styles.smallText,
            styles.emptyPad,
            styles.resultTextSecondary,
          )}>
          {t('noResults')}
        </p>
      )}

      {!hasQuery && (
        <p
          className={cn(
            styles.note,
            styles.smallText,
            styles.statusPad,
            styles.resultTextSecondary,
          )}>
          {t('noQuery')}
        </p>
      )}

      {results.length > 0 && (
        <SearchResultList
          results={results}
          hasMore={hasMore}
          loadMore={loadMore}
        />
      )}
    </div>
  );
}

/**
 * Search page.
 *
 * @returns {JSX.Element} The search page
 */
export default function SearchPage(): JSX.Element {
  const t = useTranslations('search');
  return (
    <Suspense
      fallback={
        <div className={cn(styles.page, 'prose')}>
          <p
            className={cn(
              styles.note,
              styles.smallText,
              styles.resultTextSecondary,
            )}>
            {t('loading')}
          </p>
        </div>
      }>
      <SearchPageInner />
    </Suspense>
  );
}
