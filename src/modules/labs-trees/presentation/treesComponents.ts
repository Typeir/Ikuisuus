/**
 * @fileoverview Components the labs trees MDX pages use by name.
 *
 * @module modules/labs-trees/presentation/treesComponents
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-10
 */

import { dataComponents } from './components/data/treesData';
import { TreesFrame } from './components/frame/TreesFrame';
import { TreesFinding } from './components/prose/TreesFinding';
import { TreesSpellConstant } from './components/prose/TreesSpellConstant';
import {
  TreesBudgetChart,
  TreesBudgetTable,
} from './components/spells/TreesBudgetViews';
import {
  TreesBreakEvenChart,
  TreesRaiseChart,
  TreesRulesChart,
} from './components/spells/TreesCastingCharts';
import {
  TreesCastingLevels,
  TreesLevelsChart,
} from './components/spells/TreesCastingLevels';
import {
  TreesCastingRules,
  TreesFitGrowth,
  TreesNativeDamage,
} from './components/spells/TreesCastingSweep';
import {
  TreesBreakEvenTable,
  TreesPlacementCount,
  TreesPlacementTable,
  TreesRaiseTable,
} from './components/spells/TreesCastingTables';
import {
  TreesFightTable,
  TreesRecoveryChart,
  TreesRecoveryTable,
} from './components/spells/TreesEncounterViews';
import {
  TreesEdgeChart,
  TreesEdgeTable,
} from './components/spells/TreesEdgeViews';
import {
  TreesGridTable,
  TreesHpChart,
  TreesKillChart,
  TreesKillTable,
} from './components/spells/TreesHealthCharts';
import {
  TreesNamedOvercasts,
  TreesTierChart,
  TreesWrittenRules,
} from './components/spells/TreesOvercastTables';
import {
  TreesCantripChart,
  TreesLimitChart,
  TreesReachChart,
  TreesReachTable,
} from './components/spells/TreesScalingCharts';
import { TreesSpellTiers } from './components/spells/TreesSpellTiers';
import {
  TreesAspectsTable,
  TreesOverviewTable,
  TreesPointsTable,
} from './components/tables/TreesTables';
import {
  TreesAnchorRefs,
  TreesAnchorSpells,
  TreesAnchorTable,
  TreesAnchorWaste,
  TreesMixedTurns,
} from './components/turns/TreesAnchorViews';
import {
  TreesBraceTable,
  TreesDiceConvert,
  TreesDrTable,
  TreesFoldTable,
} from './components/turns/TreesDiceViews';
import {
  TreesMoveAssaults,
  TreesMoveRatios,
  TreesMultipleTiers,
} from './components/turns/TreesMoveViews';
import {
  TreesHpTable,
  TreesOldCurve,
  TreesRoundsChart,
  TreesRoundsSweep,
} from './components/turns/TreesTurnSweep';
import {
  TreesTurnChart,
  TreesTurnFigure,
  TreesTurnSteps,
  TreesTurnTable,
} from './components/turns/TreesTurnViews';
import {
  TreesUrReturns,
  TreesUrSpells,
  TreesUrTable,
} from './components/turns/TreesUrViews';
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
  TreesRaiseTable,
  TreesBreakEvenTable,
  TreesPlacementTable,
  TreesPlacementCount,
  TreesCastingRules,
  TreesCastingLevels,
  TreesNativeDamage,
  TreesFitGrowth,
  TreesRaiseChart,
  TreesBreakEvenChart,
  TreesRulesChart,
  TreesLevelsChart,
  TreesLimitChart,
  TreesCantripChart,
  TreesReachChart,
  TreesReachTable,
  TreesHpChart,
  TreesKillChart,
  TreesKillTable,
  TreesGridTable,
  TreesBudgetChart,
  TreesBudgetTable,
  TreesFightTable,
  TreesRecoveryChart,
  TreesRecoveryTable,
  TreesEdgeChart,
  TreesEdgeTable,
  TreesNamedOvercasts,
  TreesWrittenRules,
  TreesTierChart,
  TreesTurnTable,
  TreesUrReturns,
  TreesUrSpells,
  TreesUrTable,
  TreesTurnChart,
  TreesTurnSteps,
  TreesTurnFigure,
  TreesRoundsSweep,
  TreesRoundsChart,
  TreesHpTable,
  TreesOldCurve,
  TreesAnchorTable,
  TreesAnchorRefs,
  TreesAnchorSpells,
  TreesAnchorWaste,
  TreesMixedTurns,
  TreesDrTable,
  TreesDiceConvert,
  TreesFoldTable,
  TreesBraceTable,
  TreesMoveAssaults,
  TreesMoveRatios,
  TreesMultipleTiers,
  TreeVocation,
};
