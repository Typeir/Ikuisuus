/**
 * @fileoverview Reads chart data from the marker elements an MDX chart holds as children.
 *
 * @module modules/labs-economy/presentation/charts/markers
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import {
  Children,
  isValidElement,
  type ComponentType,
  type ReactElement,
  type ReactNode,
} from 'react';

/**
 * Collects the props of every child element of one marker type.
 *
 * @param {ReactNode} children - Chart children.
 * @param {ComponentType<P>} type - Marker component.
 * @returns {P[]} Marker props in order.
 */
export function marks<P>(children: ReactNode, type: ComponentType<P>): P[] {
  return Children.toArray(children)
    .filter((c): c is ReactElement<P> => isValidElement(c) && c.type === type)
    .map((c) => c.props);
}

/**
 * Keeps the child elements of the given types, such as a caption or legend swatches.
 *
 * @param {ReactNode} children - Chart children.
 * @param {ComponentType<never>[]} types - Kept component types.
 * @returns {ReactElement[]} Kept elements in order.
 */
export function pick(
  children: ReactNode,
  types: ComponentType<never>[],
): ReactElement[] {
  return Children.toArray(children).filter(
    (c): c is ReactElement =>
      isValidElement(c) && types.includes(c.type as ComponentType<never>),
  );
}
