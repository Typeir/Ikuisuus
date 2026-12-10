/**
 * @fileoverview Constants of the fuzzy price band and its geometric middle.
 *
 * @module modules/labs-economy/domain/lib/fuzz
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

/** Appraiser dispositions drawn as pins, from -50 to +50. */
export const PINS: readonly number[] = [-50, -25, -10, 10, 25, 50];

/** Factor that dumb deals reach past either end of the band. */
export const TAIL_X = 2.2;

/**
 * Returns the geometric middle of a band, the usual price and the neutral appraisal.
 *
 * @function middle
 * @param {number} lo - Band bottom.
 * @param {number} hi - Band top.
 * @returns {number} Square root of their product.
 */
export function middle(lo: number, hi: number): number {
  return Math.sqrt(lo * hi);
}
