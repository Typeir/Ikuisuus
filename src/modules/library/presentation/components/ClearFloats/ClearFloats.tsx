/**
 * @file clearFloats.tsx
 * @description A React component that clears floated elements on the specified side.
 *
 * @module modules/library/presentation/components/ClearFloats/ClearFloats
 * @version 1.0.0
 * @author Typeir
 * @since 2026-01-20
 * @fileoverview Module for src/lib/components/mdx/clearFloats/clearFloats.tsx
*/

import { toCssValue } from '@/lib/utils/toCssValue';
import React, { CSSProperties } from 'react';
import styles from './ClearFloats.module.scss';

/** Values of the CSS `clear` property the component sets. */
export type ClearSide = 'left' | 'right' | 'both' | 'none';

/**
 * Props for {@link ClearFloats}.
 *
 * @interface ClearFloatsProps
 * @property {ClearSide} [side='both'] - Side to clear
 * @property {string | number} [height] - CSS height of the element
 * @property {string} [className] - Extra class names
 * @property {CSSProperties} [style] - Extra inline styles
 */
export interface ClearFloatsProps {
  side?: ClearSide;
  height?: string | number;
  className?: string;
  style?: CSSProperties;
}

/**
 * @function ClearFloats
 * @description A React component that clears floated elements on the specified side.
 *
 * @param {ClearFloatsProps} props
 * @param {('left' | 'right' | 'both' | 'none')} [props.side='both'] - The side to clear floats.
 * @param {string | number} [props.height] - The CSS height of the clearing element.
 * @param {string} [props.className] - Additional CSS classes for the clearing element.
 * @param {CSSProperties} [props.style] - Additional inline styles for the clearing element.
 * @returns {JSX.Element} The ClearFloats component.
 * @example
 * <ClearFloats side="left" height={20} className="my-clear" />
 */
export const ClearFloats: React.FC<ClearFloatsProps> = ({
  side = 'both',
  height,
  className,
  style,
}) => {
  const clearStyle: CSSProperties = {
    clear: side,
    height: toCssValue(height),
    ...style,
  };

  return <div className={`${className} ${styles.clear}`} style={clearStyle} />;
};

export default ClearFloats;
