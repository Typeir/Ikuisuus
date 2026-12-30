/**
 * @fileoverview Shared helpers for MDX compilation modules.
 * @module src/modules/library/infrastructure/compile/compileUtils
 *
 * @author Typeir
 * @version 0.1.0
 * @since 2026-04-28
 */

import type {
    CompileOptions,
    EvaluateMdxOptions,
} from '../../domain/compileOptions';

export type { CompileOptions };

/**
 * Merge defaults with user options and baseUrl.
 *
 * @param {EvaluateMdxOptions | undefined} mdxOptions - incoming options
 * @param {object} defaults - default plugin modules
 * @param {string | undefined} baseUrl - optional baseUrl to include
 * @returns {EvaluateMdxOptions} merged options
 */
export function buildMdxOptions(
  mdxOptions: EvaluateMdxOptions | undefined,
  defaults: {
    remarkPlugins?: unknown[];
    rehypePlugins?: unknown[];
  },
  baseUrl?: string,
): EvaluateMdxOptions {
  const remarkPlugins = [
    ...(defaults.remarkPlugins ?? []),
    ...(Array.isArray(mdxOptions?.remarkPlugins)
      ? mdxOptions!.remarkPlugins
      : []),
  ].filter(Boolean);

  const rehypePlugins = [
    ...(defaults.rehypePlugins ?? []),
    ...(Array.isArray(mdxOptions?.rehypePlugins)
      ? mdxOptions!.rehypePlugins
      : []),
  ].filter(Boolean);

  const merged: EvaluateMdxOptions = {
    ...(mdxOptions ?? {}),
    remarkPlugins,
    rehypePlugins,
    ...(baseUrl ? { baseUrl } : {}),
  } as EvaluateMdxOptions;

  return merged;
}

/**
 * Reads a module's default export, or the module itself when it has none.
 *
 * @template T
 * @param {T} mod - Imported module namespace
 * @returns {DefaultOf<T>} The default export, or the module
 */
function defaultOf<T>(mod: T): DefaultOf<T> {
  const candidate = mod as { default?: unknown };
  return (candidate.default ?? mod) as DefaultOf<T>;
}

/**
 * The default export of a module type, or the module type when it has none.
 *
 * @template T
 */
type DefaultOf<T> = T extends { default: infer D } ? D : T;

/**
 * Dynamically import MDX modules in parallel.
 */
export async function importAllAsync() {
  const [
    mdxRemote,
    rehypeAspectsMod,
    remarkAspectMod,
    remarkDiceRollMod,
    remarkUnitMod,
    remarkKeywordMod,
    remarkLibraryLinkMod,
    remarkGfmMod,
    remarkMathMod,
    rehypeKatexMod,
    rehypeSectionizeMod,
    rehypeTableColumnsMod,
    pageChainMod,
  ] = await Promise.all([
    import('next-mdx-remote-client/rsc'),
    import('./rehypeAspects'),
    import('@/lib/md/remarkAspect'),
    import('@/lib/md/remarkDiceRoll'),
    import('@/lib/md/remarkUnit'),
    import('@/lib/md/remarkKeyword'),
    import('@/lib/md/remarkLibraryLink'),
    import('remark-gfm'),
    import('remark-math'),
    import('rehype-katex'),
    import('./rehypeSectionize'),
    import('./rehypeTableColumns'),
    import('./pageChain'),
  ]);

  return {
    evaluate: mdxRemote.evaluate,
    createPageChain: pageChainMod.createPageChain,
    rehypeAspects: defaultOf(rehypeAspectsMod),
    remarkAspect: defaultOf(remarkAspectMod),
    remarkDiceRoll: defaultOf(remarkDiceRollMod),
    remarkUnit: defaultOf(remarkUnitMod),
    remarkKeyword: defaultOf(remarkKeywordMod),
    remarkLibraryLink: defaultOf(remarkLibraryLinkMod),
    remarkGfm: defaultOf(remarkGfmMod),
    remarkMath: defaultOf(remarkMathMod),
    rehypeKatex: defaultOf(rehypeKatexMod),
    rehypeSectionize: defaultOf(rehypeSectionizeMod),
    rehypeTableColumns: rehypeTableColumnsMod.default,
  };
}
