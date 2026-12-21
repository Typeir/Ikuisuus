/**
 * @fileoverview CraftResult tests
 * @description Checks the sheet, the price steps, the levels and the chart of a crafted item.
 *
 * @module tests/unit/src/modules/labs-economy/presentation/craft/CraftResult
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-21
 */

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { CATALOGUE } from '@tests/fixtures/labs-economy/craftCatalogue';
import {
  firstChoice,
  type CraftChoice,
} from '@/modules/labs-economy/domain/craft/catalogue';
import { costOf } from '@/modules/labs-economy/domain/craft/cost';
import { sheetOf } from '@/modules/labs-economy/domain/craft/sheet';
import { CraftResult } from '@/modules/labs-economy/presentation/craft/CraftResult';

const show = (choice: CraftChoice) => {
  const sheet = sheetOf(CATALOGUE, choice);
  return render(
    <CraftResult
      catalogue={CATALOGUE}
      sheet={sheet}
      cost={costOf(CATALOGUE, choice, sheet)}
    />,
  );
};

describe('CraftResult', () => {
  it('shows a Mundane weapon every purse covers at level 1', () => {
    const { container } = show(firstChoice(CATALOGUE));
    expect(screen.getByRole('heading').textContent).toBe(
      'Mundane Hilted Vexing weapon',
    );
    expect(container.textContent).toContain('Craft DC10');
    expect(container.textContent).toContain('track, from level111');
    expect(screen.getByRole('list', { name: 'Effects' }).children).toHaveLength(
      0,
    );
    expect(container.querySelector('svg')).toBeTruthy();
  });

  it('shows effects, broken rules and a cost no purse reaches', () => {
    const { container } = show({
      ...firstChoice(CATALOGUE),
      rung: 'Enhanced',
      enchants: { Keen: 2 },
      gems: { Ember: 5 },
    });
    expect(screen.getByRole('list', { name: 'Effects' }).textContent).toContain(
      'Keen 2: +2 accuracy',
    );
    expect(
      screen.getByRole('list', { name: 'Broken rules' }).textContent,
    ).toContain('2 enchantment levels on an item that holds 1');
    expect(container.textContent).toContain('never');
  });
});
