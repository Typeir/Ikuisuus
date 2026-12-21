/**
 * @fileoverview CraftWorkbench tests
 * @description Drives the bench through a weapon, its enchantments and jewels, and an armour.
 *
 * @module tests/unit/src/modules/labs-economy/presentation/craft/CraftWorkbench
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-21
 */

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { CATALOGUE } from '@tests/fixtures/labs-economy/craftCatalogue';
import { CraftWorkbench } from '@/modules/labs-economy/presentation/craft/CraftWorkbench';

const setup = () => {
  const user = userEvent.setup();
  const view = render(<CraftWorkbench catalogue={CATALOGUE} />);
  const press = (group: string, name: string) =>
    user.click(
      within(screen.getByRole('toolbar', { name: group })).getByRole('button', {
        name,
      }),
    );
  const title = () => screen.getAllByRole('heading')[0].textContent;
  return { view, press, title };
};

describe('CraftWorkbench', () => {
  it('builds a weapon from a chassis, an art, attributes and a rung', async () => {
    const { view, press, title } = setup();
    expect(title()).toBe('Mundane Hilted Vexing weapon');
    await press('Chassis', 'Hafted');
    expect(title()).toBe('Mundane Hafted Binding weapon');
    await press('Art', 'Crushing');
    await press('Attributes', 'Two-handed');
    await press('Quality', 'Enhanced');
    expect(title()).toBe('Enhanced Hafted Crushing weapon');
    expect(view.container.textContent).toContain('Die1d12');
    expect(view.container.textContent).toContain('Enhanced, 4 materials');
  });

  it('adds and removes enchantment levels and jewels', async () => {
    const { press } = setup();
    const effects = () => screen.getByRole('list', { name: 'Effects' });
    await press('Kindled', '2');
    await press('Ember <damage:fire>', 'Superior');
    expect(effects().textContent).toContain('Kindled 2: +1d4 fire damage');
    expect(effects().textContent).toContain(
      'Superior Ember <damage:fire>: 2 times per Repose, deal 1d6 fire damage',
    );
    await press('Kindled', '0');
    await press('Ember <damage:fire>', 'none');
    expect(effects().children).toHaveLength(0);
  });

  it('moves to an armour and drops the weapon effects', async () => {
    const { press, title } = setup();
    await press('Keen', '1');
    await press('Item', 'armour');
    expect(title()).toBe('Mundane Full harness');
    expect(screen.queryByRole('toolbar', { name: 'Keen' })).toBeNull();
    await press('Pattern', 'Shield');
    await press('Warded', '1');
    expect(title()).toBe('Mundane Shield');
    await press('Item', 'weapon');
    expect(title()).toBe('Mundane Hilted Vexing weapon');
  });
});
