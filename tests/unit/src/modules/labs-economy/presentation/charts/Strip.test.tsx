/**
 * @fileoverview Unit tests for the price strip and price map wrappers.
 *
 * @module tests/unit/src/modules/labs-economy/presentation/charts/Strip.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render, screen } from '@testing-library/react';
import {
  Counter,
  Dot,
  MapMark,
  PriceMap,
  Strip,
  StripMark,
} from '@/modules/labs-economy/presentation/charts/Strip';

describe('Strip', () => {
  it('draws one dot per dot element and its marks', () => {
    const { container } = render(
      <Strip label='Smithing'>
        <StripMark gp={1} label='one gp' />
        <Dot name='nail' price={0.01} />
        <Dot name='sword' price={15} colour='copper' />
      </Strip>,
    );
    expect(container.querySelectorAll('circle')).toHaveLength(2);
    expect(screen.getByText('one gp')).toBeInTheDocument();
    expect([
      Dot({ name: 'x', price: 1 }),
      StripMark({ gp: 1, label: 'l' }),
    ]).toEqual([null, null]);
  });
});

describe('PriceMap', () => {
  it('draws counters by row with marks', () => {
    const { container } = render(
      <PriceMap rows={['Food']}>
        <MapMark gp={0.2} label='a day' />
        <Counter name='bread' price={0.02} row='Food' status='kept' />
      </PriceMap>,
    );
    expect(container.querySelectorAll('circle')).toHaveLength(1);
    expect(screen.getByText('a day')).toBeInTheDocument();
    expect(container.querySelector('svg')).toHaveAttribute(
      'data-colour',
      'status',
    );
    expect([
      Counter({ name: 'x', price: 1, row: 'r', status: 'new' }),
      MapMark({ gp: 1, label: 'l' }),
    ]).toEqual([null, null]);
  });
});
