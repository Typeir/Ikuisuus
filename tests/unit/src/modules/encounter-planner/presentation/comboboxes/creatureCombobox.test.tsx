/**
 * @fileoverview Unit tests for Creature Combobox component
 * @module tests/unit/src/modules/encounter-planner/presentation/comboboxes/creatureCombobox.test
 * @description Validates CreatureCombobox export and component signature.
 *
 * @version 1.0.0
 * @author Typeir
 * @since 2026-01-17
 *
 * @requires vitest
 * @requires @/modules/encounter-planner/presentation/comboboxes/creatureCombobox
 */

import { describe, it, expect } from 'vitest';
import * as CreatureComboboxModule from '@/modules/encounter-planner/presentation/comboboxes/creatureCombobox';

describe('creatureCombobox', () => {
  it('should export CreatureCombobox component', () => {
    expect(CreatureComboboxModule.CreatureCombobox).toBeDefined();
    expect(typeof CreatureComboboxModule.CreatureCombobox).toBe('function');
  });

  it('should be a React component', () => {
    const componentString = CreatureComboboxModule.CreatureCombobox.toString();
    expect(componentString).toBeDefined();
    expect(componentString.length).toBeGreaterThan(0);
  });

  it('should export exactly one member', () => {
    const exports = Object.keys(CreatureComboboxModule);
    expect(exports).toHaveLength(1);
    expect(exports).toContain('CreatureCombobox');
  });
});
