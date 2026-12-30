/**
 * @fileoverview Compiles MDX with file-scoped imports.
 *
 * @module src/modules/library/infrastructure/compile/compileStatic
 *
 * @author Typeir
 * @version 0.1.0
 * @since 2026-04-28
 */

import { resolveReusableSource } from '@/lib/content/reusable/resolveReusableSource';
import { DEFAULT_KEYWORD_LOCALE } from '@/lib/constants/locales';
import { resolveDocumentKeywords } from '@/lib/md/resolveShardByRef';
import {
  evaluate,
  type EvaluateOptions,
  type MDXComponents,
} from 'next-mdx-remote-client/rsc';
import type { CompileOptions } from '../../domain/compileOptions';
import { buildMdxOptions } from './compileUtils';
import { createPageChain } from './pageChain';

/**
 * Compile MDX using file-wide (static) imports.
 *
 * @param {CompileOptions} opts
 * @returns {Promise<Awaited<ReturnType<typeof evaluate>>>}
 */
export async function compileStatic(opts: CompileOptions) {
  const {
    source,
    components,
    mdxOptions,
    baseUrl,
    parseFrontmatter = true,
    aspects,
  } = opts;

  const locale = opts.locale ?? DEFAULT_KEYWORD_LOCALE;
  const resolvedSource = await resolveReusableSource(source);
  const { shards, resolutions } = await resolveDocumentKeywords(
    resolvedSource,
    locale,
  );

  const result = await evaluate({
    source: resolvedSource,
    components: components as MDXComponents,
    options: {
      parseFrontmatter,
      mdxOptions: buildMdxOptions(
        mdxOptions,
        createPageChain({ locale, resolutions, aspects }),
        baseUrl,
      ),
    } as unknown as EvaluateOptions,
  });

  return { ...result, shards };
}
