/**
 * @fileoverview CraftBench tests
 * @description Checks the bench reads its catalogue from its child elements.
 *
 * @module tests/unit/src/modules/labs-economy/presentation/craft/CraftBench
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-21
 */

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { CATALOGUE } from '@tests/fixtures/labs-economy/craftCatalogue';
import {
  CraftArmourMark,
  CraftArtMark,
  CraftAttributeMark,
  CraftBench,
  CraftChassisMark,
  CraftEnchantMark,
  CraftGemMark,
  CraftPurseMark,
  CraftRarityMark,
  CraftRungMark,
} from '@/modules/labs-economy/presentation/craft/CraftBench';

describe('CraftBench', () => {
  it('renders nothing for a marker', () => {
    const { container } = render(
      <>
        <CraftChassisMark {...CATALOGUE.chassis[0]} />
        <CraftArtMark {...CATALOGUE.arts[0]} />
        <CraftAttributeMark {...CATALOGUE.attributes[0]} />
        <CraftArmourMark {...CATALOGUE.armours[0]} />
        <CraftRungMark {...CATALOGUE.rungs[0]} />
        <CraftEnchantMark {...CATALOGUE.enchants[0]} />
        <CraftGemMark {...CATALOGUE.gems[0]} />
        <CraftPurseMark {...CATALOGUE.purses[0]} />
        <CraftRarityMark {...CATALOGUE.rarities[0]} />
      </>,
    );
    expect(container.innerHTML).toBe('');
  });

  it('builds the catalogue from its children', () => {
    const { container } = render(
      <CraftBench
        surplus={3}
        jewel={1.5}
        counts='1, 1.5, 2, 3, 5'
        ladder={CATALOGUE.rules.ladder.join(',')}>
        {CATALOGUE.chassis.map((x) => (
          <CraftChassisMark key={x.name} {...x} />
        ))}
        {CATALOGUE.arts.map((x) => (
          <CraftArtMark key={x.name} {...x} />
        ))}
        {CATALOGUE.attributes.map((x) => (
          <CraftAttributeMark key={x.name} {...x} />
        ))}
        {CATALOGUE.armours.map((x) => (
          <CraftArmourMark key={x.name} {...x} />
        ))}
        {CATALOGUE.rungs.map((x) => (
          <CraftRungMark key={x.name} {...x} />
        ))}
        {CATALOGUE.enchants.map((x) => (
          <CraftEnchantMark key={x.name} {...x} />
        ))}
        {CATALOGUE.gems.map((x) => (
          <CraftGemMark key={x.name} {...x} />
        ))}
        {CATALOGUE.purses.map((x) => (
          <CraftPurseMark key={x.name} {...x} />
        ))}
        {CATALOGUE.rarities.map((x) => (
          <CraftRarityMark key={x.name} {...x} />
        ))}
      </CraftBench>,
    );
    expect(screen.getAllByRole('heading')[0].textContent).toBe(
      'Mundane Hilted Vexing weapon',
    );
    expect(screen.getByRole('toolbar', { name: 'Kindled' })).toBeTruthy();
    expect(container.textContent).toContain('hoard, from level');
  });
});
