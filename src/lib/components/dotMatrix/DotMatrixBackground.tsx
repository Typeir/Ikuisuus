/**
 * @fileoverview Renders the flashlight-reveal background
 * @module lib/components/dotMatrix/DotMatrixBackground
 * @author Typeir
 * @version 0.2.0
 * @since 2026-04-29
 */

import React from 'react';
import styles from './dotMatrix.module.scss';

type Props = {
  radius?: number;
  hidden?: boolean;
  className?: string;
  style?: React.CSSProperties;
};

/**
 * Dot grid revealed around the pointer.
 *
 * @param {Props} props - Component props
 * @param {number} [props.radius=200] - Reveal radius in px
 * @param {boolean} [props.hidden=false] - Whether the grid is invisible
 * @param {string} [props.className] - Extra class names
 * @param {React.CSSProperties} [props.style] - Inline style overrides
 */
export default React.forwardRef<HTMLDivElement, Props>(
  function DotMatrixBackground(
    { radius = 200, hidden = false, className, style: styleOverride },
    ref,
  ) {
    const style: React.CSSProperties & { '--reveal-radius'?: string } = {
      opacity: hidden ? 0 : 0.5,
      pointerEvents: hidden ? 'none' : 'auto',
    };
    if (radius != null) {
      style['--reveal-radius'] = `${radius}px`;
    }
    Object.assign(style, styleOverride);

    return (
      <div
        ref={ref}
        data-flashlight='true'
        className={className ? `${styles.reveal} ${className}` : styles.reveal}
        style={style}
        aria-hidden='true'>
        <div className={styles.aperture} data-flashlight-aperture='true'>
          <div className={styles.field} data-flashlight-field='true' />
        </div>
      </div>
    );
  },
);
