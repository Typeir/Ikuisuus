/**
 * @fileoverview Interface text read from src/labs/trees/copy.json, shared by the labs-trees tests.
 *
 * @module tests/fixtures/labs-trees/copy
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-10
 */

import { loadTreesCopy } from '@/modules/labs-trees/infrastructure/treesCopySource';
import type {
  PointsCopy,
  SpellsCopy,
  VocationCopy,
} from '@/modules/labs-trees/presentation/copy/treesCopy';

/**
 * Text of the vocation workbench.
 *
 * @type {VocationCopy}
 */
export const VOCATION_COPY: VocationCopy = loadTreesCopy().vocation;

/**
 * Text of the points table.
 *
 * @type {PointsCopy}
 */
export const POINTS_COPY: PointsCopy = loadTreesCopy().points;

/**
 * Text of the spell-tier workbench.
 *
 * @type {SpellsCopy}
 */
export const SPELLS_COPY: SpellsCopy = loadTreesCopy().spells;
