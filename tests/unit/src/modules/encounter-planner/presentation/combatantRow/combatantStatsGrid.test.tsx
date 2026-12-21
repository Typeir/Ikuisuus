/**
 * @fileoverview Unit tests for CombatantStatsGrid component
 * @description Tests the extracted stats grid sub-component.
 *
 * @version 1.0.0
 * @author Typeir
 * @since 2026-04-13
 *
 * @requires vitest - Test framework
 * @requires @/modules/encounter-planner/presentation/combatantRow/combatantStatsGrid
 */

import { CombatantStatsGrid } from '@/modules/encounter-planner/presentation/combatantRow/combatantStatsGrid';
import { describe, expect, it } from 'vitest';

describe('CombatantStatsGrid', () => {
  it('should export CombatantStatsGrid component', () => {
    expect(CombatantStatsGrid).toBeDefined();
    expect(typeof CombatantStatsGrid).toBe('function');
  });
});
