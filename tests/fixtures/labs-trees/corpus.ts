/**
 * @fileoverview Corpus read from the src/labs/trees MDX pages, shared by the labs-trees tests.
 *
 * @module tests/fixtures/labs-trees/corpus
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { vocationsBySlug } from '@/modules/labs-trees/domain/trees/model';
import type { TreesCorpus, Vocation } from '@/modules/labs-trees/domain/types';
import { readTreesCorpus } from '@/modules/labs-trees/infrastructure/treesSource';

/**
 * Vocations, spells and snapshot authored in src/labs/trees.
 *
 * @type {TreesCorpus}
 */
export const PAGE_DATA: TreesCorpus = readTreesCorpus();

/**
 * Vocations of the corpus keyed by slug.
 *
 * @type {Record<string, Vocation>}
 */
export const VOCATIONS_BY_SLUG: Record<string, Vocation> = vocationsBySlug(
  PAGE_DATA.vocations,
);
