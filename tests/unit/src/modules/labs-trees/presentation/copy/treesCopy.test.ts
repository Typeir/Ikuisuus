/**
 * @fileoverview trees copy tests
 * @description Checks that the widget text matches the artifact's labels and option values.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/copy/treesCopy
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { describe, expect, it } from 'vitest';

import {
  POINTS_COPY,
  SPELLS_COPY,
  VOCATION_COPY,
} from '@/modules/labs-trees/presentation/copy/treesCopy';

describe('treesCopy', () => {
  it('offers every mode, pricing and budget the domain knows', () => {
    expect(VOCATION_COPY.mode.map(([v]) => v)).toEqual(['any', 'own']);
    expect(VOCATION_COPY.pricing.map(([v]) => v)).toEqual(['picks', 'points']);
    expect(POINTS_COPY.budgets.map(([v]) => v)).toEqual(['median', 'max']);
  });

  it('offers every placement, show filter and sort order of the spell table', () => {
    expect(SPELLS_COPY.places.map(([v]) => v)).toEqual([
      'read',
      'today',
      'drop',
    ]);
    expect(SPELLS_COPY.shows.map(([v]) => v)).toEqual([
      'all',
      'moved',
      'big',
      'capped',
      'dropped',
      'side',
      'high',
      'lists',
    ]);
    expect(SPELLS_COPY.sorts.map(([v]) => v)).toEqual([
      'tier',
      'move',
      'casts',
      'ratio',
    ]);
    expect(SPELLS_COPY.heads).toHaveLength(10);
  });
});
