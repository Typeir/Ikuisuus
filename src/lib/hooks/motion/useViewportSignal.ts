/**
 * @fileoverview Binds a viewport watcher to a component's lifetime.
 * @module lib/hooks/motion/useViewportSignal
 * @version 2.0.0
 * @author Typeir
 * @since 2026-09-09
 */

'use client';

import { watchViewport } from '@/lib/utils/motion';
import { useEffect, useRef } from 'react';

/**
 * Watches the viewport for as long as the component is mounted.
 *
 * @param {() => void} run - What to do when something moved.
 * @param {readonly string[]} [events] - Further window events to listen for.
 * @returns {void} Nothing.
 */
export function useViewportSignal(
  run: () => void,
  events: readonly string[] = [],
): void {
  const latest = useRef(run);
  latest.current = run;

  /** Joined, so a fresh array on each render does not rebuild the listeners. */
  const names = events.join(' ');

  useEffect(
    () =>
      watchViewport(
        () => latest.current(),
        names === '' ? [] : names.split(' '),
      ),
    [names],
  );
}
