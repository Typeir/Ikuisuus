/**
 * @fileoverview The one plugin chain every content file compiles through.
 *
 * @module src/modules/library/infrastructure/compile/pageChain
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import desugarSlotAttributes from '@/lib/md/desugarSlotAttributes';
import remarkAspect from '@/lib/md/remarkAspect';
import remarkDiceRoll from '@/lib/md/remarkDiceRoll';
import remarkKeyword, { type KeywordResolutions } from '@/lib/md/remarkKeyword';
import remarkLibraryLink from '@/lib/md/remarkLibraryLink';
import remarkUnit from '@/lib/md/remarkUnit';
import stampElementNames from '@/lib/md/stampElementNames';
import { BLOCK_COMPONENTS, SLOT_HOSTS } from '@/modules/library/domain/slots';
import rehypeKatex from 'rehype-katex';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import type { PluggableList } from 'unified';
import rehypeAspects from './rehypeAspects';
import rehypeSectionize from './rehypeSectionize';
import rehypeTableColumns from './rehypeTableColumns';

/**
 * What one document needs from the chain.
 *
 * @property {string} locale - Locale of the document
 * @property {KeywordResolutions} [resolutions] - Keyword targets, for a page
 * @property {{ keys: string[]; records: string[] }} [aspects] - Aspect index, for a page
 * @property {PluggableList} [readers] - Plugins that read the tree before keywords resolve
 */
export interface PageChainOptions {
  locale: string;
  resolutions?: KeywordResolutions;
  aspects?: { keys: string[]; records: string[] };
  readers?: PluggableList;
}

/**
 * Builds the plugin lists of a document.
 *
 * @param {PageChainOptions} options - What the document needs
 * @returns {{ remarkPlugins: PluggableList; rehypePlugins: PluggableList }} Plugin lists in order
 */
export function createPageChain({
  locale,
  resolutions,
  aspects,
  readers = [],
}: PageChainOptions): {
  remarkPlugins: PluggableList;
  rehypePlugins: PluggableList;
} {
  return {
    remarkPlugins: [
      [desugarSlotAttributes, { hosts: SLOT_HOSTS }],
      stampElementNames,
      [remarkLibraryLink, { locale }],
      remarkGfm,
      remarkMath,
      remarkAspect,
      remarkDiceRoll,
      remarkUnit,
      ...readers,
      [remarkKeyword, { resolutions }],
    ],
    rehypePlugins: [
      rehypeKatex,
      rehypeTableColumns,
      [rehypeSectionize, { entryComponents: BLOCK_COMPONENTS }],
      [rehypeAspects, aspects],
    ],
  };
}
