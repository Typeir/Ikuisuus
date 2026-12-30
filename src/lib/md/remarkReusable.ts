/**
 * @fileoverview Remark plugin that puts reusable regions in place of their tags.
 * @description Runs after the readers, so they see the tag and its line.
 *
 * @module lib/md/remarkReusable
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { inlineReusables } from '@/lib/content/reusable/inlineReusables';
import type { ReusableEntry } from '@/lib/content/reusable/reusableRegistry';
import { compileSync } from '@mdx-js/mdx';
import type { Root, RootContent } from 'mdast';
import type { Plugin, PluggableList } from 'unified';
import type { Node, Parent } from 'unist';

/**
 * Options of the plugin.
 *
 * @property {ReadonlyMap<string, ReusableEntry>} registry - Reusable files by tag name
 * @property {PluggableList} plugins - Plugins the page ran before this one
 */
export interface ReusableOptions {
  registry: Map<string, ReusableEntry>;
  plugins: PluggableList;
}

/** Element of the MDX tree. */
interface ElementNode extends Node {
  name?: string | null;
}

/**
 * Parses a region as the page was parsed.
 *
 * @description The MDX compiler cleans the tree before the first plugin, and only a compile runs that step.
 * @param {string} source - Region source
 * @param {PluggableList} plugins - Plugins the page ran
 * @returns {RootContent[]} Nodes of the region
 */
function parseRegion(source: string, plugins: PluggableList): RootContent[] {
  let nodes: RootContent[] = [];
  const keep: Plugin<[], Root> = () => (tree) => {
    nodes = tree.children;
  };
  compileSync(source, { remarkPlugins: [...plugins, keep] });
  return nodes;
}

/**
 * Puts every reusable region of a registry in place of its tag.
 *
 * @param {ReusableOptions} options - Registry and page plugins
 * @returns {(tree: Root) => void} Transformer
 */
const remarkReusable: Plugin<[ReusableOptions], Root> = ({
  registry,
  plugins,
}) => {
  const visit = (parent: Parent): void => {
    parent.children = parent.children.flatMap((child) => {
      const { type, name } = child as ElementNode;
      const isTag =
        type.startsWith('mdxJsx') && registry.has(name?.split('.')[0] ?? '');
      if (isTag) {
        const tag = `<${name} />`;
        const region = inlineReusables(tag, registry);
        if (region !== tag) {
          if (type !== 'mdxJsxFlowElement') {
            throw new Error(
              `${tag} must stand on its own line (${child.position?.start.line}:1)`,
            );
          }
          return parseRegion(region, plugins);
        }
      }
      if ('children' in child) visit(child as Parent);
      return [child];
    });
  };
  return (tree) => visit(tree);
};

export default remarkReusable;
