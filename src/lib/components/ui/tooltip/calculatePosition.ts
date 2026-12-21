/**
 * @fileoverview Tooltip position calculation utility.
 *
 * @module lib/components/ui/tooltip/calculatePosition
 * @version 1.0.0
 * @author Typeir
 * @since 2026-07-10
 */

/**
 * Placement relative to the trigger.
 *
 * @typedef {'top' | 'bottom' | 'left' | 'right'} TooltipPlacement
 */
export type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right';

/**
 * Places a tooltip beside its trigger, on the opposite side when it would leave the viewport.
 *
 * @param {DOMRect} triggerRect - Trigger bounds
 * @param {DOMRect} tooltipRect - Tooltip bounds
 * @param {TooltipPlacement} placement - Preferred side
 * @param {number} [offset=8] - Gap to the trigger in px
 * @returns {{ x: number; y: number; actualPlacement: TooltipPlacement }} Viewport position and the side used
 */
export function calculatePosition(
  triggerRect: DOMRect,
  tooltipRect: DOMRect,
  placement: TooltipPlacement,
  offset = 8,
): { x: number; y: number; actualPlacement: TooltipPlacement } {
  const { innerWidth, innerHeight } = window;

  let x = 0;
  let y = 0;
  let actualPlacement = placement;

  switch (placement) {
    case 'top':
      x = triggerRect.left + (triggerRect.width - tooltipRect.width) / 2;
      y = triggerRect.top - tooltipRect.height - offset;
      break;
    case 'bottom':
      x = triggerRect.left + (triggerRect.width - tooltipRect.width) / 2;
      y = triggerRect.bottom + offset;
      break;
    case 'left':
      x = triggerRect.left - tooltipRect.width - offset;
      y = triggerRect.top + (triggerRect.height - tooltipRect.height) / 2;
      break;
    case 'right':
      x = triggerRect.right + offset;
      y = triggerRect.top + (triggerRect.height - tooltipRect.height) / 2;
      break;
  }

  const viewportMargin = 8;

  if (placement === 'top' && y < viewportMargin) {
    y = triggerRect.bottom + offset;
    actualPlacement = 'bottom';
  } else if (
    placement === 'bottom' &&
    y + tooltipRect.height > innerHeight - viewportMargin
  ) {
    y = triggerRect.top - tooltipRect.height - offset;
    actualPlacement = 'top';
  } else if (placement === 'left' && x < viewportMargin) {
    x = triggerRect.right + offset;
    actualPlacement = 'right';
  } else if (
    placement === 'right' &&
    x + tooltipRect.width > innerWidth - viewportMargin
  ) {
    x = triggerRect.left - tooltipRect.width - offset;
    actualPlacement = 'left';
  }

  x = Math.max(
    viewportMargin,
    Math.min(x, innerWidth - tooltipRect.width - viewportMargin),
  );

  return { x, y, actualPlacement };
}
