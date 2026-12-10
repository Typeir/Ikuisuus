/**
 * @fileoverview treesHref tests
 * @description Checks the path of the overview and of other pages.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/treesHref
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { describe, expect, it } from 'vitest';

import {
  OVERVIEW_PAGE,
  treesHref,
} from '@/modules/labs-trees/presentation/treesHref';

describe('treesHref', () => {
  it('maps the overview to the folder index and other pages below it', () => {
    expect(treesHref(OVERVIEW_PAGE)).toBe('/labs/trees');
    expect(treesHref('bard')).toBe('/labs/trees/bard');
  });
});
