/**
 * @fileoverview Rehype plugin inserting the Aspects row a record wears.
 * @description Marks every page title; the page decides with `aspectKeyOf` whether the title is a record.
 *
 * @module modules/library/infrastructure/compile/rehypeAspects
 * @version 1.0.0
 * @author Typeir
 * @since 2026-08-17
 */

import type { Element, ElementContent, Root, RootContent } from 'hast';
import type { Plugin } from 'unified';
import { headingAnchor } from './rehypeSectionize';
import type { Parent } from './sectionizeArticles';

/**
 * Component name emitted by plugin.
 *
 * @constant
 */
export const ASPECTS_COMPONENT_NAME = 'Aspects';

/**
 * Builds the `<Aspects section="…" />` flow element.
 *
 * @param {string} section - Metadata key resolved at render time
 * @returns {RootContent} An MDX JSX flow element node
 */
function aspectsNode(section: string, trail: readonly string[]): RootContent {
  return {
    type: 'mdxJsxFlowElement',
    name: ASPECTS_COMPONENT_NAME,
    attributes: [
      { type: 'mdxJsxAttribute', name: 'section', value: section },
      { type: 'mdxJsxAttribute', name: 'trail', value: trail.join(' ') },
    ],
    children: [],
  } as unknown as RootContent;
}

/**
 * Extract slug from node data.
 *
 * @param {Element} node - Section or article element
 * @returns {string | undefined} The slug
 */
function slugOf(node: Element): string | undefined {
  return (node.data as { slug?: string } | undefined)?.slug;
}

/**
 * Plugin factory.
 *
 * @returns {(tree: Root) => void} Transformer
 */
const rehypeAspects: Plugin<[], Root> = () => {
  /**
   * Marks each page title with the titles before it; a title counts for later
   * siblings and a quoted heading only inside its quote.
   */
  const walk = (
    node: Parent,
    initialTrail: readonly string[],
    inQuote: boolean,
  ): void => {
    let trail = initialTrail;
    for (const c of node.children) {
      const type = c.type as unknown as string;
      if (type === 'mdxJsxFlowElement') {
        walk(c as unknown as Parent, trail, inQuote);
        continue;
      }
      if (c.type !== 'element') continue;

      if (c.tagName === 'section') {
        const slug = slugOf(c);
        const heading = c.children[0];
        const isTitle = heading?.type === 'element' && heading.tagName === 'h1';
        if (slug && isTitle) {
          c.children.splice(1, 0, aspectsNode(slug, trail) as ElementContent);
        }
        if (slug && (isTitle || inQuote)) trail = [...trail, slug];
      }
      walk(
        c as unknown as Parent,
        trail,
        inQuote || c.tagName === 'blockquote',
      );
    }
  };

  return (tree: Root) => walk(tree as unknown as Parent, [], false);
};

export default rehypeAspects;
