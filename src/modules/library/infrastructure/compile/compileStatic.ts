/**
 * @fileoverview Makes a page of MDX.
 *
 * @module src/modules/library/infrastructure/compile/compileStatic
 *
 * @author Typeir
 * @version 0.1.0
 * @since 2026-04-28
 */

import { DEFAULT_KEYWORD_LOCALE } from '@/lib/constants/locales';
import { inlineReusables } from '@/lib/content/reusable/inlineReusables';
import { loadReusables } from '@/lib/content/reusable/resolveReusableSource';
import { resolveDocumentKeywords } from '@/lib/md/resolveShardByRef';
import { run } from '@mdx-js/mdx';
import matter from 'gray-matter';
import type { ResolvedShard } from '@/lib/types/api';
import { createElement, type ElementType, type ReactElement } from 'react';
import * as runtime from 'react/jsx-runtime';
import type { CompileOptions } from '../../domain/compileOptions';
import { bindComponents } from './bindComponents';
import { compilePage } from './compilePage';
import { loadCompiledPage } from './pageStore';

/**
 * A page ready to render.
 *
 * @property {ReactElement} content - The page, or an empty element when it does not compile
 * @property {Record<string, unknown>} mod - Exports of the source
 * @property {Record<string, unknown>} frontmatter - Frontmatter
 * @property {Record<string, unknown>} scope - Always empty; kept for the evaluator's result shape
 * @property {ResolvedShard[]} shards - Prose of the keywords the page uses
 * @property {Error} [error] - Why the page does not compile
 */
export interface CompiledPage {
  content: ReactElement;
  mod: Record<string, unknown>;
  frontmatter: Record<string, unknown>;
  scope: Record<string, unknown>;
  shards: ResolvedShard[];
  error?: Error;
}

/**
 * Makes a page of a source.
 *
 * @description Production runs the page the metadata step stored, when there is one.
 *
 * @param {CompileOptions} options - Source, components and page context
 * @returns {Promise<CompiledPage>} The page
 */
export async function compileStatic({
  source,
  components = {},
  baseUrl,
  parseFrontmatter = true,
  aspects,
  locale = DEFAULT_KEYWORD_LOCALE,
}: CompileOptions): Promise<CompiledPage> {
  const reusables = await loadReusables();
  const resolvedSource = inlineReusables(source, reusables);
  const { shards, resolutions } = await resolveDocumentKeywords(
    resolvedSource,
    locale,
  );
  const frontmatter = parseFrontmatter ? matter(source).data : {};

  try {
    const code =
      (process.env.NODE_ENV === 'production'
        ? await loadCompiledPage(resolvedSource, locale)
        : null) ?? compilePage({ source, locale, reusables });
    const { default: Content, ...mod } = await run(code, {
      ...runtime,
      baseUrl,
    });
    const content = createElement(Content as ElementType, {
      components: bindComponents(components, { resolutions, aspects }),
    });
    return { content, mod, frontmatter, scope: {}, shards };
  } catch (error) {
    const content = createElement('div', { className: 'mdx-empty' });
    return {
      content,
      mod: {},
      frontmatter,
      scope: {},
      shards,
      error: error as Error,
    };
  }
}
