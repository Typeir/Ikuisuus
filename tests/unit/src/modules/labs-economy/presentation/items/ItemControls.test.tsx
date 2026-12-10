/**
 * @fileoverview Unit tests for the item search and filter controls.
 *
 * @module tests/unit/src/modules/labs-economy/presentation/items/ItemControls.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ItemControls } from '@/modules/labs-economy/presentation/items/ItemControls';

/**
 * Renders the controls around two rows.
 *
 * @returns {ReturnType<typeof render>} Render result.
 */
function setup() {
  return render(
    <ItemControls
      placeholder='Search'
      searchLabel='Search items'
      one='row'
      many='rows'
      total={2}
      selects={[
        {
          field: 'status',
          label: 'Status',
          empty: 'Any status',
          items: [{ value: 'new', label: 'New' }],
        },
      ]}>
      <table>
        <tbody>
          <tr id='ale' data-text='ale food' data-status='changed'>
            <td>Ale</td>
          </tr>
          <tr id='lute' data-text='lute music' data-status='new'>
            <td>Lute</td>
          </tr>
        </tbody>
      </table>
    </ItemControls>,
  );
}

describe('ItemControls', () => {
  beforeAll(() => {
    Element.prototype.scrollTo = vi.fn();
  });

  afterEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('filters rows by search text and updates the count', async () => {
    const user = userEvent.setup();
    setup();
    expect(screen.getByText('2 rows')).toBeInTheDocument();
    await user.type(
      screen.getByRole('searchbox', { name: 'Search items' }),
      'lute',
    );
    expect(screen.getByText('1 row')).toBeInTheDocument();
    expect(document.getElementById('ale')).not.toBeVisible();
    expect(document.getElementById('lute')).toBeVisible();
  });

  it('filters rows by a select value and clears it', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('combobox', { name: 'Status' }));
    await user.click(await screen.findByRole('option', { name: 'New' }));
    expect(screen.getByText('1 row')).toBeInTheDocument();
    await user.click(screen.getByRole('combobox', { name: 'Status' }));
    await user.click(await screen.findByRole('option', { name: 'Any status' }));
    expect(screen.getByText('2 rows')).toBeInTheDocument();
  });

  it('marks and scrolls to the row named in the hash', async () => {
    window.history.replaceState(null, '', '/#lute');
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    setup();
    await act(async () => {});
    expect(document.getElementById('lute')).toHaveClass('target');
    expect(scroll).toHaveBeenCalledWith({ block: 'center' });
  });
});
