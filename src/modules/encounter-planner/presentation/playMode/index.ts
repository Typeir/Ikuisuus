/**
 * @fileoverview Play Mode Components Exports
 * @description Barrel export for play mode components.
 *
 * @module modules/encounter-planner/presentation/playMode/index
 * @version 2.0.0
 * @author Typeir
 * @since 2026-01-17
 *
 * @example
 * ```tsx
 * import { PlayMode } from '@/lib/components/encounterPlanner/playMode';
 * // CombatantRow moved to @/lib/components/encounterPlanner/combatantRow
 * import { CombatantRow } from '@/lib/components/encounterPlanner/combatantRow';
 * ```
 */

export { PlayMode } from './playMode';

/** Backwards compatibility */
export { CombatantRow as PlayModeCombatantRow } from '../combatantRow';
export type { CombatantRowProps as PlayModeCombatantRowProps } from '../combatantRow';

/** Backwards compatibility */
export {
  CombatantConditionsManager, CombatantHeroicSection, CombatantMainStats, CombatantMechanicsSection, CombatantNameSection, type CombatantConditionsManagerProps, type CombatantHeroicSectionProps, type CombatantMainStatsProps, type CombatantMechanicsSectionProps, type CombatantNameSectionProps
} from '../combatantRow';

export { getPhaseMarker, PHASE_THRESHOLDS } from '../combatantRow/utils';
export type { PhaseMarkerType } from '../combatantRow/utils';

