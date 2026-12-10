/**
 * @fileoverview Unit tests for the item filter wrapper.
 *
 * @module tests/unit/src/modules/labs-economy/presentation/items/ItemFilter.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  ItemFilter,
  ItemOption,
  ItemSelect,
} from '@/modules/labs-economy/presentation/items/ItemFilter';
import {
  ItemRow,
  ItemTable,
} from '@/modules/labs-economy/presentation/items/ItemTable';

describe('ItemFilter', () => {
  beforeAll(() => {
    Element.prototype.scrollTo = vi.fn();
  });

  it('builds selects from options and counts the rows', async () => {
    const user = userEvent.setup();
    render(
      <ItemFilter
        placeholder='Search'
        searchLabel='Search items'
        one='row'
        many='rows'>
        <ItemSelect field='status' label='Status'>
          <ItemOption>Any status</ItemOption>
          <ItemOption value='new'>New</ItemOption>
        </ItemSelect>
        <ItemSelect field='sector' label='Sector'>
          <ItemOption value='magic'>Magic</ItemOption>
        </ItemSelect>
        <ItemTable columns={['Item']}>
          <ItemRow id='a' name='A' group='G' row='R' status='new' how='h' />
          <ItemRow id='b' name='B' group='G' row='R' status='kept' how='h' />
        </ItemTable>
      </ItemFilter>,
    );
    expect(screen.getByText('2 rows')).toBeInTheDocument();
    await user.click(screen.getByRole('combobox', { name: 'Status' }));
    expect(
      await screen.findByRole('option', { name: 'New' }),
    ).toBeInTheDocument();
    expect(ItemOption({ children: 'x' })).toBeNull();
    expect(ItemSelect({ field: 'f', label: 'l', children: null })).toBeNull();
  });
});
