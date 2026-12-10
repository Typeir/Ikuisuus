/**
 * @fileoverview SpellFilters tests
 * @description Checks the row filter, selects, debounced search and tag clear of the spell table.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/spells/SpellFilters
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { DEFAULT_KNOBS } from '@/modules/labs-trees/domain/spells/model';
import { TAGS } from '@/modules/labs-trees/domain/spells/table';
import { SPELLS_COPY } from '@/modules/labs-trees/presentation/copy/treesCopy';
import {
  SEARCH_DELAY_MS,
  SpellFilters,
} from '@/modules/labs-trees/presentation/components/spells/SpellFilters';

const actions = () => ({
  onShow: vi.fn(),
  onSelect: vi.fn(),
  onQuery: vi.fn(),
  onTag: vi.fn(),
});
const tag = Object.keys(TAGS)[0];

describe('SpellFilters', () => {
  beforeAll(() => {
    Element.prototype.scrollTo = vi.fn();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('reports the row filter and every select', async () => {
    const user = userEvent.setup();
    const on = actions();
    render(
      <SpellFilters
        knobs={{ ...DEFAULT_KNOBS, list: 'bard' }}
        lists={['bard', 'wizard']}
        roles={['damage']}
        shown={12}
        copy={SPELLS_COPY}
        {...on}
      />,
    );
    expect(screen.getByText(`12 ${SPELLS_COPY.shown}`)).toBeTruthy();
    await user.click(
      screen.getByRole('button', { name: SPELLS_COPY.shows[1][1] }),
    );
    expect(on.onShow).toHaveBeenCalledWith('moved');
    await user.click(
      screen.getByRole('combobox', { name: SPELLS_COPY.listLabel }),
    );
    await user.click(
      await screen.findByRole('option', { name: SPELLS_COPY.everyList }),
    );
    expect(on.onSelect).toHaveBeenCalledWith('list', '');
    await user.click(
      screen.getByRole('combobox', { name: SPELLS_COPY.roleLabel }),
    );
    await user.click(await screen.findByRole('option', { name: 'damage' }));
    expect(on.onSelect).toHaveBeenCalledWith('role', 'damage');
    await user.click(
      screen.getByRole('combobox', { name: SPELLS_COPY.sortLabel }),
    );
    await user.click(
      await screen.findByRole('option', { name: SPELLS_COPY.sorts[2][1] }),
    );
    expect(on.onSelect).toHaveBeenCalledWith('sort', 'casts');
  });

  it('runs the search after the delay and clears the tag', () => {
    vi.useFakeTimers();
    const on = actions();
    render(
      <SpellFilters
        knobs={{ ...DEFAULT_KNOBS, sort: 'tier', tag }}
        lists={[]}
        roles={[]}
        shown={3}
        copy={SPELLS_COPY}
        {...on}
      />,
    );
    const search = screen.getByRole('searchbox', { name: SPELLS_COPY.find });
    fireEvent.change(search, { target: { value: 'fi' } });
    fireEvent.change(search, { target: { value: 'fire' } });
    act(() => {
      vi.advanceTimersByTime(SEARCH_DELAY_MS - 1);
    });
    expect(on.onQuery).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(on.onQuery).toHaveBeenCalledExactlyOnceWith('fire');
    expect(screen.getByText(new RegExp(`"${TAGS[tag]}"`))).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: SPELLS_COPY.clear }));
    expect(on.onTag).toHaveBeenCalledWith(tag);
  });
});
