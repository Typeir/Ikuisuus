/**
 * @fileoverview VocationWorkbench tests
 * @description Drives a vocation workbench through picks, points, budgets, prices and the tree select.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/vocation/VocationWorkbench
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  PAGE_DATA,
  VOCATIONS_BY_SLUG,
} from '@tests/fixtures/labs-trees/corpus';
import { talentOwners } from '@/modules/labs-trees/domain/trees/model';
import { draftCostTable } from '@/modules/labs-trees/domain/trees/points';
import { VOCATION_COPY } from '@/modules/labs-trees/presentation/copy/treesCopy';
import {
  COSTS_KEY,
  resetTreesStore,
} from '@/modules/labs-trees/presentation/state/treesStore';
import { VocationWorkbench } from '@/modules/labs-trees/presentation/components/vocation/VocationWorkbench';

const draft = draftCostTable(PAGE_DATA.vocations);
const owners = talentOwners(PAGE_DATA.vocations);
const bard = VOCATIONS_BY_SLUG.bard;
const UNDO = `[title="${VOCATION_COPY.undo}"]`;

const setup = () => {
  const user = userEvent.setup();
  const view = render(
    <VocationWorkbench
      vocation={bard}
      draft={draft}
      owners={owners}
      copy={VOCATION_COPY}
    />,
  );
  const nodeWith = (prefix: string): HTMLElement => {
    const node = [...view.container.querySelectorAll('[data-id]')].find((n) =>
      n.textContent?.includes(prefix),
    );
    if (!(node instanceof HTMLElement))
      throw new Error(`no node shows ${prefix}`);
    return node;
  };
  return { user, view, nodeWith };
};

describe('VocationWorkbench', () => {
  beforeAll(() => {
    Element.prototype.scrollTo = vi.fn();
  });

  beforeEach(() => {
    window.localStorage.clear();
    resetTreesStore();
  });

  it('takes, frees, undoes and resets picks', async () => {
    const { user, view, nodeWith } = setup();
    const slots = () => view.container.querySelectorAll(UNDO).length;
    await user.click(nodeWith('Take at level'));
    expect(slots()).toBe(1);
    await user.click(
      screen.getByRole('button', { name: /^Free pick at level/ }),
    );
    expect(slots()).toBe(2);
    await user.click(view.container.querySelectorAll(UNDO)[1]);
    expect(slots()).toBe(1);
    await user.click(screen.getByRole('button', { name: VOCATION_COPY.reset }));
    expect(slots()).toBe(0);
  });

  it('selects a tree in the one-tree mode and scrolls to it', async () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    const { user, view } = setup();
    await user.click(
      screen.getByRole('button', { name: VOCATION_COPY.mode[1][1] }),
    );
    expect(view.container.textContent).toContain('Another tree');
    await user.click(
      screen.getByRole('combobox', { name: VOCATION_COPY.spec }),
    );
    await user.click(
      await screen.findByRole('option', { name: bard.specs[1].name }),
    );
    await act(async () => {
      await new Promise((r) => requestAnimationFrame(() => r(null)));
    });
    expect(scroll).toHaveBeenCalledWith({ block: 'start', behavior: 'smooth' });
  });

  it('buys with points, changes budget and level, and edits prices', async () => {
    const { user, view, nodeWith } = setup();
    await user.click(
      screen.getByRole('button', { name: VOCATION_COPY.pricing[1][1] }),
    );
    expect(view.container.textContent).toContain(VOCATION_COPY.ownPath);
    await user.click(
      screen.getByRole('button', { name: VOCATION_COPY.budgets[0][1] }),
    );
    expect(view.container.textContent).toContain(
      VOCATION_COPY.budgetWhy.median,
    );
    await user.click(nodeWith('Buy for'));
    expect(view.container.textContent).toContain('Bought at level');
    await user.click(screen.getByRole('button', { name: /^Next level/ }));
    await user.click(screen.getByTitle('Go back to this level'));
    expect(screen.getByText('Buying now')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: VOCATION_COPY.reset }));
    const first = bard.specs[0].talents[0];
    const target = draft[first.id].cost === 3 ? '1 ribbon' : '3 heavy';
    await user.click(
      screen.getByRole('combobox', {
        name: `${VOCATION_COPY.costOf} ${first.name}`,
      }),
    );
    await user.click(await screen.findByRole('option', { name: target }));
    expect(window.localStorage.getItem(COSTS_KEY)).toContain(first.id);
    expect(view.container.textContent).toContain(
      `1${VOCATION_COPY.changedTail}`,
    );
    await user.click(
      screen.getByRole('button', { name: VOCATION_COPY.copyChanges }),
    );
    expect(view.container.querySelector('textarea')?.value).toContain(
      first.name,
    );
    await user.click(
      screen.getByRole('button', { name: VOCATION_COPY.resetCosts }),
    );
    expect(window.localStorage.getItem(COSTS_KEY)).toBe('{}');
  });
});
