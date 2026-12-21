/**
 * @fileoverview Whether a reader has scrolled as far as they can.
 * @module lib/utils/atPageEnd
 * @author Typeir
 * @version 1.0.0
 * @since 2026-09-10
 */

/**
 * How near the end counts as the end, in pixels.
 *
 * @description Zoom and fractional heights can leave the last pixel of a
 * scroll unreachable.
 */
const SLACK = 2;

/**
 * Whether the page can be scrolled no further.
 *
 * @remarks At the end of the page the last item counts as reached because it
 * can never be scrolled up to the reading line.
 *
 * @param {number} scrolled - How far the page has been scrolled.
 * @param {number} screen - Height of the screen, in pixels.
 * @param {number} page - Height of the whole page, in pixels.
 * @param {number} [slack] - How near the end counts as the end.
 * @returns {boolean} True when there is nothing left to scroll.
 */
export function atPageEnd(
  scrolled: number,
  screen: number,
  page: number,
  slack: number = SLACK,
): boolean {
  if (!Number.isFinite(scrolled) || !Number.isFinite(screen)) return false;
  if (!Number.isFinite(page) || page <= 0) return false;

  return scrolled + screen >= page - slack;
}
