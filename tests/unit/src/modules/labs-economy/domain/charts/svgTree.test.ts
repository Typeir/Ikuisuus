/**
 * @fileoverview Unit tests for the svg tree builders.
 *
 * @module tests/unit/src/modules/labs-economy/domain/charts/svgTree.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import {
  el,
  root,
  styled,
  txt,
} from '@/modules/labs-economy/domain/charts/svgTree';

describe('svgTree', () => {
  it('builds elements with and without children', () => {
    expect(el('line', { x1: 1 })).toEqual({ tag: 'line', attrs: { x1: 1 } });
    expect(el('g', {}, [txt({ x: 2 }, 'a')])).toEqual({
      tag: 'g',
      attrs: {},
      children: [{ tag: 'text', attrs: { x: 2 }, text: 'a' }],
    });
  });

  it('adds a style and builds the root svg', () => {
    expect(styled(el('rect', {}), { fill: 'var(--color-text)' }).style).toEqual(
      { fill: 'var(--color-text)' },
    );
    expect(root(10, 20, 'chart', [])).toEqual({
      tag: 'svg',
      attrs: {
        viewBox: '0 0 10 20',
        width: 10,
        role: 'img',
        'aria-label': 'chart',
      },
      children: [],
    });
  });
});
