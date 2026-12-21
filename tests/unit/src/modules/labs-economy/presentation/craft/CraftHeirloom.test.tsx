/**
 * @fileoverview CraftHeirloom tests
 * @description Checks the heirloom card, its blocks and its MDX source.
 *
 * @module tests/unit/src/modules/labs-economy/presentation/craft/CraftHeirloom
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-21
 */

import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { CraftHeirloom } from '@/modules/labs-economy/presentation/craft/CraftHeirloom';

describe('CraftHeirloom', () => {
  it('draws the brief, the numbers, a trait, a feature and the source', () => {
    const { container } = render(
      <CraftHeirloom
        gp={4000}
        heirloom={{
          title: 'Superior Hilted Vexing weapon',
          slots: [
            ['rarity', 'Rare'],
            ['base', 'Hilted, Edged, Vexing'],
            ['quality', 'Superior'],
            ['damage', '1d10'],
          ],
          traits: [['Keen 1', '+1 accuracy']],
          features: [['Superior Ember (damage:fire)', 'Burn twice per Repose']],
        }}
      />,
    );
    expect(container.querySelector('h3')?.textContent).toContain(
      'Superior Hilted Vexing weapon, ',
    );
    expect(
      container.querySelector('[data-heirloom-brief]')?.textContent,
    ).toContain('Superior hilted, Edged, Vexing');
    expect(
      container.querySelector('[data-heirloom-stats]')?.textContent,
    ).toContain('1d10');
    expect(
      container.querySelector('[data-kind="trait"]')?.textContent,
    ).toContain('Keen 1');
    expect(
      container.querySelector('[data-kind="feature"]')?.textContent,
    ).toContain('Burn twice per Repose');
    expect(container.querySelector('pre')?.textContent).toContain(
      '<Heirloom\n  rarity="Rare"',
    );
  });
});
