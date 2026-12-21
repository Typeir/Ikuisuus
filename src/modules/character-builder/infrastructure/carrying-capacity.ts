/**
 * @fileoverview Carrying Capacity Calculations
 * @description Implementation for computing carrying capacity thresholds.
 *
 * @module modules/character-builder/infrastructure/carrying-capacity
 * @version 1.0.0
 * @author Typeir
 * @since 2026-06-02
 */

import {
    SIZE_MULTIPLIERS,
    STR_TABLE,
    type CapacityThresholds,
    type CreatureSize,
} from '@/modules/character-builder/domain/carrying-capacity';

const TOP_STRENGTH = Math.max(...Object.keys(STR_TABLE).map(Number));

const QUADRUPED_FACTOR = 1.5;

/**
 * Computes carrying capacity thresholds for a given Strength score, size, and
 * bipedal/quadruped status.
 *
 * @function computeCapacity
 * @param {number} strength - Character Strength score (>= 1)
 * @param {CreatureSize} [size] - Creature size; defaults to `'medium'`
 * @param {boolean} [isQuadruped] - True for quadruped creatures
 * @returns {CapacityThresholds} Light / medium / heavy thresholds in burdens
 */
export const computeCapacity = (
  strength: number,
  size: CreatureSize = 'medium',
  isQuadruped: boolean = false,
): CapacityThresholds => {
  if (strength < 1) {
    return { light: 0, medium: 0, heavy: 0 };
  }

  const base = STR_TABLE[Math.min(strength, TOP_STRENGTH)] ?? STR_TABLE[10];

  const sizeMultiplier = SIZE_MULTIPLIERS[size] * (isQuadruped ? QUADRUPED_FACTOR : 1);

  return {
    light: Math.floor(base.light * sizeMultiplier),
    medium: Math.floor(base.medium * sizeMultiplier),
    heavy: Math.floor(base.heavy * sizeMultiplier),
  };
};
