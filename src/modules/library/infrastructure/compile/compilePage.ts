/**
 * @fileoverview Compiles one content source to the code of its page.
 * @description Its output depends on the source and the locale only.
 *
 * @module modules/library/infrastructure/compile/compilePage
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import type { ReusableEntry } from '@/lib/content/reusable/reusableRegistry';
import { blankFrontmatter } from '@/lib/md/blankFrontmatter';
import { compileSync } from '@mdx-js/mdx';
import type { PluggableList } from 'unified';
import { createPageChain } from './pageChain';

/**
 * One source to compile.
 *
 * @property {string} source - File contents
 * @property {string} locale - Locale shorthand links expand into
 * @property {Map<string, ReusableEntry>} [reusables] - Reusable files by tag name
 * @property {PluggableList} [readers] - Plugins that read the tree
 * @property {'mdx' | 'md'} [format] - Syntax of the source
 */
export interface PageSource {
  source: string;
  locale: string;
  reusables?: Map<string, ReusableEntry>;
  readers?: PluggableList;
  format?: 'mdx' | 'md';
}

/**
 * Compiles a source to a function body.
 *
 * @param {PageSource} page - Source and what reads it
 * @returns {string} Code `runPage` runs
 */
export function compilePage({
  source,
  locale,
  reusables,
  readers,
  format = 'mdx',
}: PageSource): string {
  return String(
    compileSync(blankFrontmatter(source), {
      format,
      outputFormat: 'function-body',
      ...createPageChain({ locale, reusables, readers }),
    }),
  );
}
