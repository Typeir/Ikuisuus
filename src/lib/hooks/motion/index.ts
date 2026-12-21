/**
 * @fileoverview Lifetime bindings for the plain motion watchers.
 * @module lib/hooks/motion
 * @version 2.0.0
 * @author Typeir
 * @since 2026-09-09
 *
 * @remarks Each hook only ends the subscription of a watcher in
 * `lib/utils/motion` with its component.
 */

export { useFrameLoop } from './useFrameLoop';
export { useResizeSignal } from './useResizeSignal';
export { useStuck, type Stuck } from './useStuck';
export { useViewportSignal } from './useViewportSignal';
