/**
 * @fileoverview The lengths a sheet reads off the page it is laid on.
 * @module modules/library/presentation/components/slots/sheet/sheetMeasure
 * @version 1.0.0
 * @author Typeir
 * @since 2026-09-09
 */

import { setPx, setPxOrDrop } from '@/lib/utils/motion';

/**
 * The layout's own bars, and the properties the sheet keeps their heights in.
 *
 * @description The sheet's header stands as tall as the sidebar's title and
 * its footer as tall as the sidebar's footer.
 */
const EDGES: ReadonlyArray<readonly [string, string]> = [
  ['.sidebar-header', '--sheet-headline'],
  ['.sidebar-footer', '--sheet-footline'],
];

/**
 * Writes the lengths a sheet cannot know from a stylesheet.
 *
 * @remarks The ground of the header ends at the page edges because any surplus
 * width lets a narrow screen pan sideways.
 * @remarks Lengths are rounded up because a fraction too short shows a hairline
 * of the page.
 * @remarks Reads the height of the layout's bars and never sets it because a
 * set height makes the menu below them stutter.
 *
 * @param {HTMLElement} box - The run holding the page.
 * @param {HTMLElement} shelf - The sheet root the properties are written on.
 * @returns {void} Nothing.
 */
export function measureSheet(box: HTMLElement, shelf: HTMLElement): void {
  const root = document.documentElement;

  /**
   * Bounds of the run and not of the bar, because a footer is positioned from
   * these numbers.
   */
  const edges = box.getBoundingClientRect();
  setPx(shelf, '--sheet-bleed-start', Math.ceil(Math.max(0, edges.left)));
  setPx(
    shelf,
    '--sheet-bleed-end',
    Math.ceil(Math.max(0, root.clientWidth - edges.right)),
  );

  for (const [selector, prop] of EDGES) {
    const edge = document.querySelector(selector);
    const tall = edge ? edge.getBoundingClientRect().height : null;
    setPxOrDrop(shelf, prop, tall === null ? null : Math.ceil(tall));
  }
}
