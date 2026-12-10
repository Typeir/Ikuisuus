/**
 * @fileoverview Unit tests for the every-item table.
 *
 * @module tests/unit/src/modules/labs-economy/presentation/items/ItemTable.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render, screen } from '@testing-library/react';
import {
  ItemRow,
  ItemTable,
} from '@/modules/labs-economy/presentation/items/ItemTable';

vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children }: React.ComponentProps<'a'>) => (
    <a href={href}>{children}</a>
  ),
}));

describe('ItemTable', () => {
  it('renders headings and a full row', () => {
    const { container } = render(
      <ItemTable columns={['Item', 'Corpus']} numeric={[1]}>
        <ItemRow
          id='legacy'
          name='Legacy'
          group='Heirlooms'
          row='Heirlooms'
          sector='magic'
          status='new'
          corpus={50}
          price={40000}
          band={[20000, 100000]}
          floor={672.12}
          sub='Legendary band'
          trade='Painting'
          rung='Familiar'
          makers='Painting: Pigments'
          how='Legendary band'
          note='power check'
        />
      </ItemTable>,
    );
    const tr = container.querySelector('tbody tr') as HTMLTableRowElement;
    expect(tr).toHaveAttribute('data-sector', 'magic');
    expect(tr.dataset.text).toBe(
      'legacy heirlooms painting painting: pigments legendary band power check',
    );
    expect(screen.getByRole('link', { name: 'Painting' })).toHaveAttribute(
      'href',
      '/labs/economy/trades/painting',
    );
    expect(screen.getByText('New')).toBeInTheDocument();
    expect(screen.getByText('200,000')).toBeInTheDocument();
    expect(screen.getByText(', familiar+')).toBeInTheDocument();
    expect(screen.getByText('power check')).toBeInTheDocument();
    expect(container.querySelector('[data-fuzz]')).not.toBeNull();
    expect(container.querySelectorAll('th')[1].className).not.toBe('');
  });

  it('renders dashes and blanks for a row without prices', () => {
    const { container } = render(
      <ItemTable columns={['Item']}>
        <ItemRow
          id='crest'
          name='Crest'
          group='Trinkets'
          row='Trinkets and packs'
          status='no market'
          how='not a market good'
        />
      </ItemTable>,
    );
    const cells = container.querySelectorAll('td');
    expect(cells[1]).toHaveTextContent('–');
    expect(cells[2]).toHaveTextContent('–');
    expect(cells[5]).toHaveTextContent('');
    expect(cells[6]).toBeEmptyDOMElement();
    expect(container.querySelector('tbody tr')).toHaveAttribute(
      'data-sector',
      'mundane',
    );
    expect(container.querySelector('th')?.className).toBe('');
  });
});
