/**
 * @fileoverview Tests the splice of reusable regions.
 *
 * @module tests/unit/src/lib/md/remarkReusable.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import remarkReusable from '@/lib/md/remarkReusable';
import { compileSync } from '@mdx-js/mdx';
import type { Root } from 'mdast';
import { describe, expect, it } from 'vitest';

/** Registry with a file that uses another one. */
const REGISTRY = new Map(
  Object.entries({ Outer: '## Outer\n\n<Inner />', Inner: 'Inner text.', Lone: '<Overcast>more</Overcast>' }).map(
    ([name, body]) => [name, { name, filePath: name, body, regions: {} }],
  ),
);

/**
 * Parses a source and splices its regions.
 *
 * @param {string} source - Source
 * @returns {string} Types of the top nodes
 */
function splice(source: string): string {
  let types = '';
  const keep = () => (tree: Root) => {
    types = tree.children.map(({ type }) => type).join(' ');
  };
  compileSync(source, {
    remarkPlugins: [
      [remarkReusable, { registry: REGISTRY, plugins: [] }],
      keep,
    ],
  });
  return types;
}

describe('remarkReusable', () => {
  it('puts a region and the regions inside it in place', () => {
    expect(splice('A\n\n<Outer />\n\nB')).toBe(
      'paragraph heading paragraph paragraph',
    );
  });

  it('unwraps a lone element as the page does', () => {
    expect(splice('<Lone />')).toBe('mdxJsxFlowElement');
  });

  it('leaves other elements alone', () => {
    expect(splice('<Other />')).toBe('mdxJsxFlowElement');
  });

  it('refuses a tag inside a sentence', () => {
    expect(() => splice('Use <Inner /> here.')).toThrow('its own line');
  });
});
