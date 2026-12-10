/**
 * @fileoverview Components the labs trees MDX pages use by name.
 *
 * @module modules/labs-trees/presentation/treesComponents
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { dataComponents } from './components/data/treesData';
import { TreesFrame } from './components/frame/TreesFrame';
import { TreesFinding } from './components/prose/TreesFinding';
import { TreesSpellConstant } from './components/prose/TreesSpellConstant';
import { TreesSpellTiers } from './components/spells/TreesSpellTiers';
import {
  TreesAspectsTable,
  TreesOverviewTable,
  TreesPointsTable,
} from './components/tables/TreesTables';
import { TreeVocation } from './components/vocation/TreeVocation';

/**
 * Labs trees components by MDX name, data elements included.
 *
 * @type {Record<string, unknown>}
 */
export const treesComponents: Record<string, unknown> = {
  ...dataComponents,
  TreesFrame,
  TreesFinding,
  TreesSpellConstant,
  TreesOverviewTable,
  TreesAspectsTable,
  TreesPointsTable,
  TreesSpellTiers,
  TreeVocation,
};
