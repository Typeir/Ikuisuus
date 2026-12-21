/**
 * @fileoverview Measurement and lifecycle plumbing for CSS-driven motion.
 * @module lib/utils/motion
 * @version 1.0.0
 * @author Typeir
 * @since 2026-09-09
 *
 * @remarks Nothing here animates anything or knows about React; the motion
 * itself is in the stylesheets.
 * @remarks Each watcher returns the function that stops it.
 */

export { frameLoop, type FrameLoop } from './frameLoop';
export { setPx, setPxOrDrop } from './setPx';
export { watchResize } from './watchResize';
export { watchStuck } from './watchStuck';
export { watchVisible } from './watchVisible';
export { watchViewport } from './watchViewport';
