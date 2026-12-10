/**
 * @fileoverview Unit tests for the chart marker readers.
 *
 * @module tests/unit/src/modules/labs-economy/presentation/charts/markers.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import {
  marks,
  pick,
} from '@/modules/labs-economy/presentation/charts/markers';

const A = (_props: { n: number }) => null;
const B = (_props: { s: string }) => null;

describe('marks', () => {
  it('collects the props of one marker type and skips text', () => {
    const children = [
      '\n',
      <A key='1' n={1} />,
      <B key='2' s='x' />,
      <A key='3' n={2} />,
    ];
    expect(marks(children, A)).toEqual([{ n: 1 }, { n: 2 }]);
  });
});

describe('pick', () => {
  it('keeps the elements of the given types', () => {
    const kept = pick([<A key='1' n={1} />, <B key='2' s='x' />, 'text'], [B]);
    expect(kept).toHaveLength(1);
    expect(kept[0].props).toEqual({ s: 'x' });
  });
});
