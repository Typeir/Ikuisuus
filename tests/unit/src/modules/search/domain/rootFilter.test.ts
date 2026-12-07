/**
 * @fileoverview Tests for limiting a search to the mounted roots.
 * @module tests/unit/src/modules/search/domain/rootFilter.test
 */

import { rootFilter } from '@/modules/search/domain/rootFilter';
import { describe, expect, it } from 'vitest';

describe('rootFilter', () => {
  it('accepts live pages only when nothing is mounted', () => {
    expect(rootFilter([])).toEqual({ root: { any: ['live'] } });
  });

  it('accepts the mounted folders as well', () => {
    expect(rootFilter(['quarantine'])).toEqual({
      root: { any: ['live', 'quarantine'] },
    });
  });
});
