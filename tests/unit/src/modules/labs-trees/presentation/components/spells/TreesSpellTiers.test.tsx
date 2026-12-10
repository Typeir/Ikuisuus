/**
 * @fileoverview TreesSpellTiers tests
 * @description Checks that the server entry renders one row per spell of level one and up.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/spells/TreesSpellTiers
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { PAGE_DATA } from '@tests/fixtures/labs-trees/corpus';
import { resetTreesStore } from '@/modules/labs-trees/presentation/state/treesStore';
import { TreesSpellTiers } from '@/modules/labs-trees/presentation/components/spells/TreesSpellTiers';

describe('TreesSpellTiers', () => {
  beforeEach(() => {
    resetTreesStore();
  });

  it('renders the spell table from the corpus', () => {
    const { container } = render(<TreesSpellTiers />);
    expect(container.querySelectorAll('tbody tr')).toHaveLength(
      PAGE_DATA.spells.filter((s) => s.level >= 1).length,
    );
  });
});
