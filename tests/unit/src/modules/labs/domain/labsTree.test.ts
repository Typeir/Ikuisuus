/**
 * @fileoverview Unit tests for the labs navigation tree builder.
 *
 * @module tests/unit/src/modules/labs/domain/labsTree.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-10
 */

import { isIndexRoute } from '@/lib/constants/content';
import {
  LABS_SECTION,
  LABS_TREE_SLOT_ID,
  labsTree,
} from '@/modules/labs/domain/labsTree';
import { describe, expect, it } from 'vitest';

describe('labsTree', () => {
  it('nests routes into folders and leaves, in route order', () => {
    const tree = labsTree([
      ['economy'],
      ['economy', 'items'],
      ['economy', 'trades', 'alchemy'],
      ['trees'],
      ['trees', 'spells'],
      ['solo-page'],
    ]);

    expect(tree).toEqual([
      {
        name: 'Economy',
        path: 'economy',
        children: [
          { name: 'Economy', path: 'economy/main' },
          { name: 'Items', path: 'economy/items' },
          {
            name: 'Trades',
            path: 'economy/trades',
            children: [{ name: 'Alchemy', path: 'economy/trades/alchemy' }],
          },
        ],
      },
      {
        name: 'Trees',
        path: 'trees',
        children: [
          { name: 'Trees', path: 'trees/main' },
          { name: 'Spells', path: 'trees/spells' },
        ],
      },
      { name: 'Solo Page', path: 'solo-page' },
    ]);
  });

  it('marks the page of a folder as the index the sidebar expects', () => {
    const [economy] = labsTree([['economy'], ['economy', 'items']]);

    expect(isIndexRoute(economy.path, economy.children?.[0].path ?? '')).toBe(
      true,
    );
  });

  it('returns nothing for no routes', () => {
    expect(labsTree([])).toEqual([]);
  });

  it('names the section and the slot', () => {
    expect(LABS_SECTION).toBe('labs');
    expect(LABS_TREE_SLOT_ID).toBe('labs-tree-slot');
  });
});
