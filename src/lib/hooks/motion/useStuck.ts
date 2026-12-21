/**
 * @fileoverview Binds a sticky watcher to a component's lifetime and render.
 * @module lib/hooks/motion/useStuck
 * @version 2.0.0
 * @author Typeir
 * @since 2026-09-09
 */

'use client';

import { watchStuck } from '@/lib/utils/motion';
import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';

/**
 * What a watched sticky element reports.
 *
 * @property {boolean} stuck - Whether it is pinned, for rendering.
 * @property {RefObject<boolean>} pinned - The same answer, for reading in an effect.
 */
export interface Stuck {
  stuck: boolean;
  pinned: RefObject<boolean>;
}

/**
 * Says whether a sticky element has reached its resting line.
 *
 * @remarks The ref is for effects of the same commit, which would read the
 * state before it changes.
 *
 * @param {RefObject<HTMLElement | null>} row - The sticky element.
 * @param {number} offset - Where it comes to rest, in pixels from the top.
 * @returns {Stuck} Whether it is pinned, as state and as a ref.
 */
export function useStuck(
  row: RefObject<HTMLElement | null>,
  offset: number,
): Stuck {
  const [stuck, setStuck] = useState(false);
  const pinned = useRef(false);

  useEffect(
    () =>
      watchStuck(row.current, offset, (on) => {
        pinned.current = on;
        setStuck(on);
      }),
    [row, offset],
  );

  return { stuck, pinned };
}
