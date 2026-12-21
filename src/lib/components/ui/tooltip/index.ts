/**
 * @fileoverview Tooltip barrel export
 * @module src/lib/components/ui/tooltip/index
 * @author Typeir
 * @version 1.0.0
 * @since 2026-01-17
 */

export { Tooltip, WithTooltip, withTooltip } from './tooltip';
export type { TooltipProps, TooltipPlacement } from './tooltip';
export { useTooltipAnchor, type TooltipAnchor } from './useTooltipAnchor';
export {
  TOOLTIP_EXIT_DURATION,
  useTooltipVisibility,
  type TooltipVisibility,
  type TooltipVisibilityOptions,
} from './useTooltipVisibility';
