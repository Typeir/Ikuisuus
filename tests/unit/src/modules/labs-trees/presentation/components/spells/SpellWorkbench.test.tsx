/**
 * @fileoverview SpellWorkbench tests
 * @description Drives the spell-tier screen through its knobs and filters against the domain rows.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/spells/SpellWorkbench
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { PAGE_DATA } from '@tests/fixtures/labs-trees/corpus';
import { spellsGoldenText } from '@tests/fixtures/labs-trees/harness';
import {
  DEFAULT_KNOBS,
  spellRows,
  type SpellKnobs,
} from '@/modules/labs-trees/domain/spells/model';
import { shownRows, TAGS } from '@/modules/labs-trees/domain/spells/table';
import { SPELLS_COPY } from '@/modules/labs-trees/presentation/copy/treesCopy';
import { resetTreesStore } from '@/modules/labs-trees/presentation/state/treesStore';
import { SpellWorkbench } from '@/modules/labs-trees/presentation/components/spells/SpellWorkbench';
import { SEARCH_DELAY_MS } from '@/modules/labs-trees/presentation/components/spells/SpellFilters';

const squash = (s: string): string => s.replace(/\s+/g, '');
const shownOf = (st: SpellKnobs): number =>
  shownRows(spellRows(PAGE_DATA.spells, st), st).length;
const expectShown = (n: number): void => {
  expect(document.body.textContent).toMatch(
    new RegExp(`(^|\\D)${n} ${SPELLS_COPY.shown}`),
  );
};

describe('SpellWorkbench', () => {
  beforeAll(() => {
    Element.prototype.scrollTo = vi.fn();
  });

  beforeEach(() => {
    resetTreesStore();
  });

  it('renders the default table and every switch', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <SpellWorkbench spells={PAGE_DATA.spells} copy={SPELLS_COPY} />,
    );
    expect(container.querySelectorAll('tbody tr')).toHaveLength(
      shownOf({ ...DEFAULT_KNOBS }),
    );
    expect(squash(spellsGoldenText())).toContain(
      squash(container.querySelector('table')?.textContent ?? ''),
    );
    await user.click(
      screen.getByRole('button', { name: SPELLS_COPY.places[2][1] }),
    );
    await user.click(
      screen.getByRole('button', { name: SPELLS_COPY.sides[1][1] }),
    );
    await user.click(
      screen.getByRole('button', { name: SPELLS_COPY.shows[1][1] }),
    );
    const st: SpellKnobs = {
      ...DEFAULT_KNOBS,
      place: 'drop',
      side: false,
      show: 'moved',
    };
    expectShown(shownOf(st));
    fireEvent.change(screen.getByLabelText(SPELLS_COPY.knobs[0][1]), {
      target: { value: '95' },
    });
    fireEvent.change(screen.getByLabelText(SPELLS_COPY.base), {
      target: { value: '5' },
    });
    expectShown(shownOf({ ...st, acc: 95, base: 5 }));
  });

  it('filters by tag, list, sort and name', async () => {
    const user = userEvent.setup();
    render(<SpellWorkbench spells={PAGE_DATA.spells} copy={SPELLS_COPY} />);
    const tag = Object.keys(TAGS).find((t) =>
      PAGE_DATA.spells.some((s) => s.migration.includes(t)),
    ) as string;
    await user.click(
      screen.getByRole('button', { name: new RegExp(`^${TAGS[tag]} \\d+$`) }),
    );
    expectShown(shownOf({ ...DEFAULT_KNOBS, tag }));
    await user.click(screen.getByRole('button', { name: SPELLS_COPY.clear }));
    const list = PAGE_DATA.spells[0].lists[0];
    await user.click(
      screen.getByRole('combobox', { name: SPELLS_COPY.listLabel }),
    );
    await user.click(await screen.findByRole('option', { name: list }));
    await user.click(
      screen.getByRole('combobox', { name: SPELLS_COPY.roleLabel }),
    );
    await user.click(
      await screen.findByRole('option', { name: SPELLS_COPY.everyRole }),
    );
    await user.click(
      screen.getByRole('combobox', { name: SPELLS_COPY.sortLabel }),
    );
    await user.click(
      await screen.findByRole('option', { name: SPELLS_COPY.sorts[1][1] }),
    );
    await user.click(
      screen.getByRole('combobox', { name: SPELLS_COPY.sortLabel }),
    );
    await user.click(
      await screen.findByRole('option', { name: SPELLS_COPY.byLevel }),
    );
    expectShown(shownOf({ ...DEFAULT_KNOBS, list }));
    await user.click(
      screen.getByRole('combobox', { name: SPELLS_COPY.sortLabel }),
    );
    await user.click(
      await screen.findByRole('option', { name: SPELLS_COPY.sorts[0][1] }),
    );
    expectShown(shownOf({ ...DEFAULT_KNOBS, list, sort: 'tier' }));
    vi.useFakeTimers();
    const name = PAGE_DATA.spells[0].name;
    fireEvent.change(
      screen.getByRole('searchbox', { name: SPELLS_COPY.find }),
      { target: { value: name } },
    );
    act(() => {
      vi.advanceTimersByTime(SEARCH_DELAY_MS);
    });
    vi.useRealTimers();
    expectShown(shownOf({ ...DEFAULT_KNOBS, list, sort: 'tier', q: name }));
  });

  it('filters by role', async () => {
    const user = userEvent.setup();
    render(<SpellWorkbench spells={PAGE_DATA.spells} copy={SPELLS_COPY} />);
    const role = [...new Set(PAGE_DATA.spells.map((s) => s.role))].sort()[0];
    await user.click(
      screen.getByRole('combobox', { name: SPELLS_COPY.roleLabel }),
    );
    await user.click(await screen.findByRole('option', { name: role }));
    expect(shownOf({ ...DEFAULT_KNOBS, role })).toBeLessThan(
      shownOf({ ...DEFAULT_KNOBS }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('option', { name: role })).toBeNull(),
    );
    expectShown(shownOf({ ...DEFAULT_KNOBS, role }));
  });
});
