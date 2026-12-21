/**
 * @fileoverview withTooltip HOC
 * @module lib/components/ui/tooltip/withTooltip
 * @version 1.0.0
 * @author Typeir
 * @since 2026-07-10
 */

'use client';

import type { ComponentType, ReactNode } from 'react';
import { Tooltip, type TooltipPlacement } from './tooltip';

/**
 * Wraps a component so that it takes `tooltip` and `tooltipPlacement` props.
 *
 * @param {ComponentType<P>} WrappedComponent - Component to wrap
 * @returns {ComponentType<P & { tooltip?: ReactNode; tooltipPlacement?: TooltipPlacement }>} Wrapped component
 */
export function withTooltip<P extends object>(
  WrappedComponent: ComponentType<P>,
): ComponentType<P & { tooltip?: ReactNode; tooltipPlacement?: TooltipPlacement }> {
  const C = ({ tooltip, tooltipPlacement = 'top', ...props }: P & { tooltip?: ReactNode; tooltipPlacement?: TooltipPlacement }) => {
    return <Tooltip content={tooltip} placement={tooltipPlacement}><WrappedComponent {...(props as P)} /></Tooltip>;
  };
  C.displayName = 'WithTooltip(' + (WrappedComponent.displayName || WrappedComponent.name || 'Component') + ')';
  return C;
}
