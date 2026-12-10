/**
 * @fileoverview PriceList tests
 * @description Checks the price rows, the cost select, the copy text and the reset button.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/vocation/PriceList
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import {
  PAGE_DATA,
  VOCATIONS_BY_SLUG,
} from '@tests/fixtures/labs-trees/corpus';
import {
  costLookup,
  draftCostTable,
} from '@/modules/labs-trees/domain/trees/points';
import { priceRows } from '@/modules/labs-trees/domain/trees/vocation';
import { VOCATION_COPY } from '@/modules/labs-trees/presentation/copy/treesCopy';
import { PriceList } from '@/modules/labs-trees/presentation/components/vocation/PriceList';

const draft = draftCostTable(PAGE_DATA.vocations);
const bard = VOCATIONS_BY_SLUG.bard;
const first = bard.specs[0].talents[0];
const other = draft[first.id].cost === 3 ? 1 : 3;

describe('PriceList', () => {
  beforeAll(() => {
    Element.prototype.scrollTo = vi.fn();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders draft rows with no change and disabled buttons', () => {
    const rows = priceRows(bard, draft, {}, costLookup(draft, {}));
    const { container } = render(
      <PriceList
        rows={rows}
        changed={0}
        copyText={() => ''}
        onCost={vi.fn()}
        onReset={vi.fn()}
        copy={VOCATION_COPY}
      />,
    );
    expect(container.querySelector('h2#prices')?.textContent).toBe(
      VOCATION_COPY.prices,
    );
    expect(container.querySelectorAll('tbody tr')).toHaveLength(rows.length);
    expect(container.querySelector('tbody tr')?.textContent).toContain(
      `${VOCATION_COPY.claudeSays} ${rows[0].why}`,
    );
    expect(
      screen.getByRole('button', { name: VOCATION_COPY.copyChanges }),
    ).toBeDisabled();
    expect(container.querySelector('textarea')?.hidden).toBe(true);
  });

  it('marks overrides, copies the change text and wires the select and reset', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn(() => Promise.reject(new Error('denied')));
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    const costs = { [first.id]: other };
    const rows = priceRows(bard, draft, costs, costLookup(draft, costs));
    const onCost = vi.fn();
    const onReset = vi.fn();
    const { container } = render(
      <PriceList
        rows={rows}
        changed={1}
        copyText={() => 'change text'}
        onCost={onCost}
        onReset={onReset}
        copy={VOCATION_COPY}
      />,
    );
    expect(container.textContent).toContain(`1${VOCATION_COPY.changedTail}`);
    expect(container.querySelector('tbody tr')?.textContent).toContain(
      `${VOCATION_COPY.yours} (${VOCATION_COPY.draftWas} ${draft[first.id].cost})`,
    );
    await user.click(
      screen.getByRole('button', { name: VOCATION_COPY.copyChanges }),
    );
    expect(writeText).toHaveBeenCalledWith('change text');
    const out = container.querySelector('textarea') as HTMLTextAreaElement;
    expect(out.hidden).toBe(false);
    expect(out.value).toBe('change text');
    await user.click(
      screen.getByRole('button', { name: VOCATION_COPY.resetCosts }),
    );
    expect(onReset).toHaveBeenCalled();
    await user.click(
      screen.getByRole('combobox', {
        name: `${VOCATION_COPY.costOf} ${first.name}`,
      }),
    );
    await user.click(await screen.findByRole('option', { name: '2 feature' }));
    expect(onCost).toHaveBeenCalledWith(first.id, 2);
  });

  it('ignores a cost select that a form fill clears', async () => {
    const user = userEvent.setup();
    const rows = priceRows(bard, draft, {}, costLookup(draft, {}));
    const onCost = vi.fn();
    const { container } = render(
      <PriceList
        rows={rows}
        changed={0}
        copyText={() => ''}
        onCost={onCost}
        onReset={vi.fn()}
        copy={VOCATION_COPY}
      />,
    );
    const native = container.querySelector(
      'tbody tr select',
    ) as HTMLSelectElement;
    await user.selectOptions(native, '');
    expect(native.value).toBe('');
    expect(onCost).not.toHaveBeenCalled();
  });
});
