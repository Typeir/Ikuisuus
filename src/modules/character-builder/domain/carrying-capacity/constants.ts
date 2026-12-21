/**
 * @fileoverview Carrying Capacity Constants
 * @description Domain constants and lookup tables for carrying capacity calculations.
 *
 * @module modules/character-builder/domain/carrying-capacity/constants
 * @version 1.0.0
 * @author Typeir
 * @since 2026-06-02
 */

import type { CapacityThresholds, CreatureSize } from './types';

/**
 * Carrying capacity in burdens for Strength Score 1-80.
 *
 * @constant STR_TABLE
 */
export const STR_TABLE: Record<number, CapacityThresholds> = {
  1: { light: 2, medium: 4, heavy: 6 },
  2: { light: 4, medium: 8, heavy: 12 },
  3: { light: 6, medium: 12, heavy: 18 },
  4: { light: 8, medium: 16, heavy: 24 },
  5: { light: 10, medium: 20, heavy: 30 },
  6: { light: 12, medium: 24, heavy: 36 },
  7: { light: 14, medium: 28, heavy: 42 },
  8: { light: 16, medium: 32, heavy: 48 },
  9: { light: 18, medium: 36, heavy: 54 },
  10: { light: 20, medium: 40, heavy: 60 },
  11: { light: 22, medium: 44, heavy: 66 },
  12: { light: 24, medium: 48, heavy: 72 },
  13: { light: 26, medium: 52, heavy: 78 },
  14: { light: 28, medium: 56, heavy: 84 },
  15: { light: 30, medium: 60, heavy: 90 },
  16: { light: 32, medium: 64, heavy: 96 },
  17: { light: 34, medium: 68, heavy: 102 },
  18: { light: 36, medium: 72, heavy: 108 },
  19: { light: 38, medium: 76, heavy: 114 },
  20: { light: 40, medium: 80, heavy: 120 },
  21: { light: 44, medium: 88, heavy: 132 },
  22: { light: 48, medium: 96, heavy: 144 },
  23: { light: 52, medium: 104, heavy: 156 },
  24: { light: 56, medium: 112, heavy: 168 },
  25: { light: 60, medium: 120, heavy: 180 },
  26: { light: 64, medium: 128, heavy: 192 },
  27: { light: 68, medium: 136, heavy: 204 },
  28: { light: 72, medium: 144, heavy: 216 },
  29: { light: 76, medium: 152, heavy: 228 },
  30: { light: 80, medium: 160, heavy: 240 },
  31: { light: 86, medium: 172, heavy: 258 },
  32: { light: 92, medium: 184, heavy: 276 },
  33: { light: 98, medium: 196, heavy: 294 },
  34: { light: 104, medium: 208, heavy: 312 },
  35: { light: 110, medium: 220, heavy: 330 },
  36: { light: 116, medium: 232, heavy: 348 },
  37: { light: 122, medium: 244, heavy: 366 },
  38: { light: 128, medium: 256, heavy: 384 },
  39: { light: 134, medium: 268, heavy: 402 },
  40: { light: 140, medium: 280, heavy: 420 },
  41: { light: 148, medium: 296, heavy: 444 },
  42: { light: 156, medium: 312, heavy: 468 },
  43: { light: 164, medium: 328, heavy: 492 },
  44: { light: 172, medium: 344, heavy: 516 },
  45: { light: 180, medium: 360, heavy: 540 },
  46: { light: 188, medium: 376, heavy: 564 },
  47: { light: 196, medium: 392, heavy: 588 },
  48: { light: 204, medium: 408, heavy: 612 },
  49: { light: 212, medium: 424, heavy: 636 },
  50: { light: 220, medium: 440, heavy: 660 },
  51: { light: 230, medium: 460, heavy: 690 },
  52: { light: 240, medium: 480, heavy: 720 },
  53: { light: 250, medium: 500, heavy: 750 },
  54: { light: 260, medium: 520, heavy: 780 },
  55: { light: 270, medium: 540, heavy: 810 },
  56: { light: 280, medium: 560, heavy: 840 },
  57: { light: 290, medium: 580, heavy: 870 },
  58: { light: 300, medium: 600, heavy: 900 },
  59: { light: 310, medium: 620, heavy: 930 },
  60: { light: 320, medium: 640, heavy: 960 },
  61: { light: 332, medium: 664, heavy: 996 },
  62: { light: 344, medium: 688, heavy: 1032 },
  63: { light: 356, medium: 712, heavy: 1068 },
  64: { light: 368, medium: 736, heavy: 1104 },
  65: { light: 380, medium: 760, heavy: 1140 },
  66: { light: 392, medium: 784, heavy: 1176 },
  67: { light: 404, medium: 808, heavy: 1212 },
  68: { light: 416, medium: 832, heavy: 1248 },
  69: { light: 428, medium: 856, heavy: 1284 },
  70: { light: 440, medium: 880, heavy: 1320 },
  71: { light: 454, medium: 908, heavy: 1362 },
  72: { light: 468, medium: 936, heavy: 1404 },
  73: { light: 482, medium: 964, heavy: 1446 },
  74: { light: 496, medium: 992, heavy: 1488 },
  75: { light: 510, medium: 1020, heavy: 1530 },
  76: { light: 524, medium: 1048, heavy: 1572 },
  77: { light: 538, medium: 1076, heavy: 1614 },
  78: { light: 552, medium: 1104, heavy: 1656 },
  79: { light: 566, medium: 1132, heavy: 1698 },
  80: { light: 580, medium: 1160, heavy: 1740 },
};

/**
 * Bipedal size multipliers relative to Medium = 1.
 *
 * @constant SIZE_MULTIPLIERS
 */
export const SIZE_MULTIPLIERS: Record<CreatureSize, number> = {
  fine: 1 / 8,
  diminutive: 1 / 4,
  tiny: 1 / 2,
  small: 3 / 4,
  medium: 1,
  large: 2,
  huge: 4,
  gargantuan: 8,
  colossal: 16,
};

/**
 * Quadruped size multipliers (replaces bipedal multiplier when the creature is
 * a quadruped).
 *
 * @constant QUADRUPED_MULTIPLIERS
 */
export const QUADRUPED_MULTIPLIERS: Partial<Record<CreatureSize, number>> = {
  medium: 1.5,
  large: 3,
  huge: 6,
  gargantuan: 12,
  colossal: 24,
};

/**
 * Speed, Dodge and roll penalties applied at each load tier.
 *
 * @constant LOAD_PENALTIES
 */
export const LOAD_PENALTIES = {
  light: { speedLoss: 0, speedFactor: 1, maxSpeed: null, dodgeFactor: 1, disadvantage: 'none' },
  medium: { speedLoss: 1, speedFactor: 1, maxSpeed: null, dodgeFactor: 1, disadvantage: 'none' },
  heavy: { speedLoss: 0, speedFactor: 0.5, maxSpeed: null, dodgeFactor: 0.5, disadvantage: 'dex' },
  over: { speedLoss: 0, speedFactor: 1, maxSpeed: 1, dodgeFactor: 0, disadvantage: 'all' },
} as const;
