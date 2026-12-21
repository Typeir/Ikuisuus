/**
 * @fileoverview Reports when a sticky element takes its ground.
 * @module lib/utils/motion/watchStuck
 * @version 1.0.0
 * @author Typeir
 * @since 2026-09-09
 */

import { scrollParentOf } from '../scrollParentOf';

/**
 * Watches a sticky element and says when it reaches its resting line.
 *
 * @remarks The root is pulled in past the resting line, so the ratio leaves 1
 * when the element sticks.
 * @remarks The rect check leaves out an element that still arrives from below
 * and is also partly outside.
 * @remarks The threshold 0 is there for a jump, which takes the element from
 * outside the root straight to pinned.
 *
 * @param {HTMLElement | null} el - The sticky element.
 * @param {number} offset - Where it comes to rest, in pixels from the top.
 * @param {(stuck: boolean) => void} told - Given the answer on every change.
 * @returns {() => void} Stops watching.
 */
export function watchStuck(
  el: HTMLElement | null,
  offset: number,
  told: (stuck: boolean) => void,
): () => void {
  if (!el || typeof IntersectionObserver === 'undefined') return () => {};

  const edge = offset + 1;
  const observer = new IntersectionObserver(
    ([entry]) => {
      /**
       * Pin line of the viewport or the scrolling frame; `rootBounds` includes
       * the margin below.
       */
      const line = entry.rootBounds?.top ?? edge;
      told(
        entry.intersectionRatio < 1 && entry.boundingClientRect.top <= line,
      );
    },
    {
      root: scrollParentOf(el),
      threshold: [0, 1],
      rootMargin: `-${edge}px 0px 0px 0px`,
    },
  );

  observer.observe(el);
  return () => observer.disconnect();
}
