/**
 * @fileoverview Tests the tree helpers.
 *
 * @module tests/unit/scripts/metadata/golden/nodes.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import {
  attributesOf,
  gatherPhrasing,
  isComponent,
} from '@scripts/metadata/golden/nodes';
import { describe, expect, it } from 'vitest';

describe('nodes', () => {
  it('tells a component from an HTML tag', () => {
    expect(isComponent({ type: 'mdxJsxFlowElement', name: 'Spell' })).toBe(true);
    expect(isComponent({ type: 'mdxJsxFlowElement', name: 'div' })).toBe(false);
  });

  it('reads text, flags and expressions', () => {
    expect(
      attributesOf({
        type: 'mdxJsxFlowElement',
        attributes: [
          { type: 'mdxJsxAttribute', name: 'a', value: 'x' },
          { type: 'mdxJsxAttribute', name: 'b', value: null },
          { type: 'mdxJsxAttribute', name: 'c', value: { value: '[1]' } },
        ],
      }),
    ).toEqual({ a: 'x', b: true, c: '[1]' });
  });

  it('wraps a run of inline nodes with its place', () => {
    const at = (line: number) => ({
      start: { line, column: 1 },
      end: { line, column: 2 },
    });
    const wrapped = gatherPhrasing([
      { type: 'text', value: 'a', position: at(2) },
      { type: 'strong', children: [], position: at(3) },
      { type: 'heading', position: at(5) },
    ]);
    expect(wrapped.map(({ type }) => type)).toEqual(['paragraph', 'heading']);
    expect(wrapped[0].position).toEqual({
      start: { line: 2, column: 1 },
      end: { line: 3, column: 2 },
    });
  });

  it('places a run without a position on the given line', () => {
    const [run] = gatherPhrasing([{ type: 'text', value: 'a' }], 7);
    expect(run.position?.start.line).toBe(7);
  });
});
