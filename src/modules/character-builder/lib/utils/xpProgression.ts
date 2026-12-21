/**
 * @fileoverview XP progression lookup tables and helpers.
 *
 * @module modules/character-builder/lib/utils/xpProgression
 * @version 2.0.0
 * @author Typeir
 * @since 2026-05-12
 */

/**
 * XP required to reach each level index (1-based).
 *
 * @constant {number[]} XP_THRESHOLDS
 */
export const XP_THRESHOLDS: number[] = [
  0, 0, 30, 90, 270, 650, 1400, 2300, 3400, 4800, 6400, 8500, 10000,
  12000, 14000, 16500, 19500, 22500, 26500, 30500, 35500, 50000,
  65000, 80000, 100000, 125000, 150000, 180000, 210000, 250000, 300000,
];

/**
 * Maximum supported XP level (1–30).
 *
 * @constant {number} MAX_XP_LEVEL
 */
export const MAX_XP_LEVEL = 30;

/**
 * Returns the character level for the given XP total.
 *
 * @function getLevelFromXP
 * @param {number} xp - Total accumulated experience points
 * @returns {number} Character level (1–{@link MAX_XP_LEVEL})
 */
export function getLevelFromXP(xp: number): number {
  let level = 1;
  for (let i = 1; i <= MAX_XP_LEVEL; i++) {
    if (xp >= XP_THRESHOLDS[i]) {
      level = i;
    } else {
      break;
    }
  }
  return level;
}

/**
 * Returns the minimum XP required to be at the given level.
 *
 * @function getXPForLevel
 * @param {number} level - Target character level
 * @returns {number} XP threshold for that level
 */
export function getXPForLevel(level: number): number {
  if (level < 1 || level > MAX_XP_LEVEL) return 0;
  return XP_THRESHOLDS[level];
}

/**
 * Returns a power-law position (0–100) for the given XP along the
 * 0 → {@link XP_THRESHOLDS}[{@link MAX_XP_LEVEL}] axis.
 *
 * @function getXpAxisPosition
 * @param {number} xp - Total accumulated experience points (clamped to [0, maxXp])
 * @returns {number} Power-law position along the XP axis (0–100)
 */
export function getXpAxisPosition(xp: number): number {
  const maxXp = XP_THRESHOLDS[MAX_XP_LEVEL];
  const clamped = Math.max(0, Math.min(xp, maxXp));
  if (clamped === 0) return 0;
  return Math.pow(clamped / maxXp, 0.325) * 100;
}

/**
 * Returns percentage progress (0–100) from the current level's XP floor
 * toward the next level's XP threshold.
 *
 * @function getXPProgressPercent
 * @param {number} xp - Total accumulated experience points
 * @returns {number} Percent progress toward the next level (0–100)
 */
export function getXPProgressPercent(xp: number): number {
  const level = getLevelFromXP(xp);
  if (level >= MAX_XP_LEVEL) return 100;
  const floor = XP_THRESHOLDS[level];
  const ceiling = XP_THRESHOLDS[level + 1];
  return Math.round(((xp - floor) / (ceiling - floor)) * 100);
}
