/**
 * @fileoverview Library Content Body
 * @description Resolves a library slug and renders the compiled article.
 *
 * @module modules/library/presentation/LibraryContent/LibraryContent
 * @version 1.0.0
 * @author Typeir
 * @since 2026-08-05
 */

import ClientRenderer from '@/app/[locale]/utils/clientRendererLazy';
import { logger } from '@/lib/logging/logger';
import { ArticleMetadataProvider } from '@/modules/library/application/context/ArticleMetadataContext';
import {
  resolveAndCompileContent,
  type LibraryBasePath,
} from '@/modules/library/application/use-cases';
import { DraftOverlay } from '@/modules/mdx-editor/presentation/DraftOverlay/DraftOverlay';
import { EditPageButton } from '@/modules/mdx-editor/presentation/EditPageButton/EditPageButton';
import { printColumnsOf } from '@/modules/library/domain/printLayout';
import { notFound, redirect } from 'next/navigation';
import type { JSX } from 'react';
import { HashNavigationProvider, SectionTrack } from '../components';
import { KeywordShardProvider } from '../components/Keyword/KeywordShardContext';
import { LibraryArticle } from '../LibraryArticle';
import articleStyles from '../LibraryArticle/LibraryArticle.module.scss';
import { MdRawPage } from '../MdRawPage';

const log = logger.child({ module: 'LibraryContent' });

/**
 * @interface LibraryContentProps
 * @property {string[]} slug - Route slug segments beneath the locale
 * @property {string} locale - Active locale code
 * @property {LibraryBasePath} [basePath='library'] - Route tree this render belongs to
 */
export interface LibraryContentProps {
  slug: string[];
  locale: string;
  basePath?: LibraryBasePath;
}

/**
 * Resolves and renders one library article.
 *
 * @component
 * @param {LibraryContentProps} props - Component props
 * @param {string[]} props.slug - Route slug segments beneath the locale
 * @param {string} props.locale - Active locale code
 * @param {LibraryBasePath} [props.basePath='library'] - Route tree this render belongs to
 * @returns {Promise<JSX.Element>} The rendered article
 */
export const LibraryContent = async ({
  slug,
  locale,
  basePath = 'library',
}: LibraryContentProps): Promise<JSX.Element> => {
  const resolved = await resolveAndCompileContent({ slug, locale, basePath });

  if (resolved.kind === 'redirect') {
    redirect(resolved.href);
  }

  if (resolved.kind === 'not-found') {
    notFound();
  }

  if (resolved.kind === 'md') {
    return (
      <MdRawPage
        slugPath={resolved.slugPath}
        rawContent={resolved.rawContent}
      />
    );
  }

  if (!resolved.evalResult || resolved.evalResult.error) {
    log.warning('MDX precompilation failed, falling back to ClientRenderer', {
      slugPath: resolved.slugPath,
      error: resolved.evalResult?.error
        ? String(resolved.evalResult.error)
        : resolved.compileError
          ? String(resolved.compileError)
          : 'Unknown error',
    });

    return (
      <div className={`prose ${articleStyles.frame}`}>
        <h1 className={articleStyles.fallbackTitle}>{resolved.slugPath}</h1>
        <LibraryArticle
          containerClassName={articleStyles.centered}
          titleAction={
            <EditPageButton slug={resolved.slugPath} locale={locale} />
          }>
          <ClientRenderer locale={locale} slug={resolved.slugPath} />
        </LibraryArticle>
      </div>
    );
  }

  return (
    <DraftOverlay locale={locale} slug={resolved.slugPath}>
      <HashNavigationProvider />
      <SectionTrack />
      <ArticleMetadataProvider metadata={resolved.articleMetadata}>
        <LibraryArticle
          streamText={resolved.streamText}
          printColumns={printColumnsOf(resolved.evalResult.frontmatter)}
          titleAction={
            <EditPageButton slug={resolved.slugPath} locale={locale} />
          }>
          <KeywordShardProvider shards={resolved.shards ?? []}>
            {resolved.evalResult.content}
          </KeywordShardProvider>
        </LibraryArticle>
      </ArticleMetadataProvider>
    </DraftOverlay>
  );
};
