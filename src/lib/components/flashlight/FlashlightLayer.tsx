/**
 * @fileoverview Client wrapper to mount the flashlight reveal layer and pointer tracker
 * @module lib/components/flashlight/FlashlightLayer
 * @author Typeir
 * @version 0.1.0
 * @since 2026-04-29
 */

'use client';

import DotMatrixBackground from '@/lib/components/dotMatrix/DotMatrixBackground';
import MouseTracker from '@/lib/components/mouseTracker/MouseTracker';
import React from 'react';

type Props = {
  radius?: number;
};

/**
 * Dot grid with a pointer tracker, hidden until the first mouse move.
 *
 * @param {Props} props - Component props
 * @param {number} [props.radius=220] - Reveal radius in px
 * @returns {JSX.Element} Background layer
 */
export default function FlashlightLayer({ radius = 220 }: Props) {
  const bgRef = React.useRef<HTMLDivElement | null>(null);
  const [hasMouseMoved, setHasMouseMoved] = React.useState(false);

  const handleFirstMouseMove = React.useCallback(() => {
    setHasMouseMoved(true);
  }, []);

  return (
    <>
      <DotMatrixBackground 
        ref={bgRef} 
        radius={radius} 
        hidden={!hasMouseMoved}
      />
      <MouseTracker targetRef={bgRef} onFirstMove={handleFirstMouseMove} />
    </>
  );
}
