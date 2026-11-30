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
import remarkAspect from '@/lib/md/remarkAspect';
import remarkDiceRoll from '@/lib/md/remarkDiceRoll';
import remarkKeyword from '@/lib/md/remarkKeyword';
import remarkUnit from '@/lib/md/remarkUnit';
import { DEFAULT_KEYWORD_LOCALE } from '@/lib/constants/locales';
import desugarSlotAttributes from '@/lib/md/desugarSlotAttributes';
import stampElementNames from '@/lib/md/stampElementNames';
import { BLOCK_COMPONENTS, SLOT_HOSTS } from '@/modules/library/domain/slots';
import { resolveDocumentKeywords } from '@/lib/md/resolveShardByRef';
import remarkLibraryLink from '@/lib/md/remarkLibraryLink';
import {
  evaluate,
  type EvaluateOptions,
  type MDXComponents,
} from 'next-mdx-remote-client/rsc';
import rehypeKatex from 'rehype-katex';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import type { CompileOptions } from '../../domain/compileOptions';
import { buildMdxOptions } from './compileUtils';
import rehypeAspects from './rehypeAspects';
import rehypeSectionize from './rehypeSectionize';
import rehypeTableColumns from './rehypeTableColumns';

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
        {
          remarkPlugins: [
            [desugarSlotAttributes, { hosts: SLOT_HOSTS }],
            stampElementNames,
            [remarkLibraryLink, { locale }],
            remarkGfm,
            remarkMath,
            remarkAspect,
            remarkDiceRoll,
            remarkUnit,
            [remarkKeyword, { resolutions }],
          ],
          rehypePlugins: [
            rehypeKatex,
            rehypeTableColumns,
            [rehypeSectionize, { entryComponents: BLOCK_COMPONENTS }],
            [rehypeAspects, aspects],
          ],
        },
        baseUrl,
      ),
    } as unknown as EvaluateOptions,
  });

  return { ...result, shards };
}
