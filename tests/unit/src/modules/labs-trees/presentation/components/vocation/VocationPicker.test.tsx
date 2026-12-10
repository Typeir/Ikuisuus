/**
 * @fileoverview VocationPicker tests
 * @description Checks both picker bodies against the domain views and every action.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/vocation/VocationPicker
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { VOCATIONS_BY_SLUG } from '@tests/fixtures/labs-trees/corpus';
import {
  freeButton,
  nextLevelButton,
  pickSlots,
  pointsSteps,
  specOptions,
} from '@/modules/labs-trees/domain/trees/picker';
import type { VocState } from '@/modules/labs-trees/domain/types';
import { VOCATION_COPY } from '@/modules/labs-trees/presentation/copy/treesCopy';
import {
  type PickerActions,
  VocationPicker,
} from '@/modules/labs-trees/presentation/components/vocation/VocationPicker';

const bard = VOCATIONS_BY_SLUG.bard;
const firstTalent = bard.specs[0].talents[0];
const secondSpecTalent = bard.specs[1].talents[0];

const actions = (): PickerActions => ({
  mode: vi.fn(),
  pricing: vi.fn(),
  budget: vi.fn(),
  spec: vi.fn(),
  free: vi.fn(),
  reset: vi.fn(),
  undo: vi.fn(),
  next: vi.fn(),
  step: vi.fn(),
});

describe('VocationPicker', () => {
  it('renders slots in the picks model and wires its buttons', async () => {
    const vs: VocState = {
      spec: bard.specs[0].slug,
      picks: [firstTalent.id, 'free', secondSpecTalent.id],
    };
    const on = actions();
    const { container } = render(
      <VocationPicker
        copy={VOCATION_COPY}
        mode='any'
        pricing='picks'
        budget='max'
        specs={specOptions(bard, vs)}
        body={{ slots: pickSlots(bard, vs, 'any'), free: freeButton(bard, vs) }}
        on={on}
      />,
    );
    expect(container.textContent).toContain(VOCATION_COPY.everyOpen);
    expect(
      container.querySelectorAll(`[title="${VOCATION_COPY.undo}"]`),
    ).toHaveLength(3);
    await userEvent.click(screen.getByText(secondSpecTalent.name));
    expect(on.undo).toHaveBeenCalledWith(2);
    await userEvent.click(
      screen.getByRole('button', { name: freeButton(bard, vs).label }),
    );
    expect(on.free).toHaveBeenCalled();
    await userEvent.click(
      screen.getByRole('button', { name: VOCATION_COPY.reset }),
    );
    expect(on.reset).toHaveBeenCalled();
    await userEvent.click(
      screen.getByRole('button', { name: VOCATION_COPY.mode[1][1] }),
    );
    expect(on.mode).toHaveBeenCalledWith('own');
    await userEvent.click(
      screen.getByRole('button', { name: VOCATION_COPY.pricing[1][1] }),
    );
    expect(on.pricing).toHaveBeenCalledWith('points');
  });

  it('renders a tree select in the one-tree mode', async () => {
    Element.prototype.scrollTo = vi.fn();
    const user = userEvent.setup();
    const vs: VocState = { spec: bard.specs[0].slug, picks: [] };
    const on = actions();
    const { container } = render(
      <VocationPicker
        copy={VOCATION_COPY}
        mode='own'
        pricing='picks'
        budget='max'
        specs={specOptions(bard, vs)}
        body={{ slots: pickSlots(bard, vs, 'own'), free: freeButton(bard, vs) }}
        on={on}
      />,
    );
    const native = container.querySelector('select') as HTMLSelectElement;
    expect([...native.options].map((o) => o.textContent)).toEqual([
      '',
      ...bard.specs.map((s) => s.name),
    ]);
    await user.click(
      screen.getByRole('combobox', { name: VOCATION_COPY.spec }),
    );
    await user.click(
      await screen.findByRole('option', { name: bard.specs[1].name }),
    );
    expect(on.spec).toHaveBeenCalledWith(bard.specs[1].slug);
  });

  it('leaves the tree select empty without a selected tree and ignores a cleared one', async () => {
    Element.prototype.scrollTo = vi.fn();
    const user = userEvent.setup();
    const vs: VocState = { spec: bard.specs[0].slug, picks: [] };
    const on = actions();
    const picker = (selected: boolean) => (
      <VocationPicker
        copy={VOCATION_COPY}
        mode='own'
        pricing='picks'
        budget='max'
        specs={specOptions(bard, vs).map((s) =>
          selected ? s : { ...s, selected: false },
        )}
        body={{ slots: pickSlots(bard, vs, 'own'), free: freeButton(bard, vs) }}
        on={on}
      />
    );
    const { container, rerender } = render(picker(true));
    const native = container.querySelector('select') as HTMLSelectElement;
    expect(native.value).toBe(bard.specs[0].slug);
    await user.selectOptions(native, '');
    expect(on.spec).not.toHaveBeenCalled();
    rerender(picker(false));
    expect(native.value).toBe('');
  });

  it('renders steps in the points model and wires its buttons', async () => {
    const pts = { lvl: 1, buys: [{ id: firstTalent.id, at: 0 }] };
    const budget = [2, 2, 2];
    const on = actions();
    const steps = pointsSteps(bard, pts, budget);
    render(
      <VocationPicker
        copy={VOCATION_COPY}
        mode='any'
        pricing='points'
        budget='median'
        specs={[]}
        body={{
          bank: 'bank line',
          next: nextLevelButton(bard, pts, budget),
          steps,
        }}
        on={on}
      />,
    );
    expect(screen.getByText('bank line').tagName).toBe('STRONG');
    await userEvent.click(screen.getByText(firstTalent.name));
    expect(on.step).toHaveBeenCalledWith(0);
    expect(screen.getByText(steps[2].text).closest('button')?.disabled).toBe(
      true,
    );
    await userEvent.click(
      screen.getByRole('button', {
        name: nextLevelButton(bard, pts, budget).label,
      }),
    );
    expect(on.next).toHaveBeenCalled();
    await userEvent.click(
      screen.getByRole('button', { name: VOCATION_COPY.budgets[1][1] }),
    );
    expect(on.budget).toHaveBeenCalledWith('max');
    await userEvent.click(
      screen.getByRole('button', { name: VOCATION_COPY.reset }),
    );
    expect(on.reset).toHaveBeenCalled();
  });
});
