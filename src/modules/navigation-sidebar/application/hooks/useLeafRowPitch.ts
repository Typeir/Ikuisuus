/**
 * @fileoverview Row pitch for the virtualized sidebar, resolved from the root font size
 * @description The static list spaces leaves by its 1.25rem line box plus the
 * 0.25rem gap of the sidebar `.tree` class.
 *
 * @module modules/navigation-sidebar/application/hooks/useLeafRowPitch
 * @author Typeir
 * @version 1.0.0
 * @since 2026-08-28
 */

'use client';

import { usePersistentUiSelector } from '@/lib/context/PersistentUiContext';
import { FALLBACK_ROOT_PX, measureRootPx } from '@/lib/hooks/useRootPx';
import { useEffect, useState } from 'react';

/**
 * Leaf row pitch in rem
 *
 * @constant
 * @type {number}
 */
export const LEAF_ROW_PITCH_REM = 1.5;

export { FALLBACK_ROOT_PX, measureRootPx };

/**
 * Pixel pitch of one virtualized leaf row, tracking the root font size.
 *
 * @returns {number} Row pitch in whole px
 */
export function useLeafRowPitch(): number {
  const textScale = usePersistentUiSelector((state) => state.textScale);
  const [rootPx, setRootPx] = useState(measureRootPx);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setRootPx(measureRootPx()));
    return () => cancelAnimationFrame(frame);
  }, [textScale]);

  return Math.round(rootPx * LEAF_ROW_PITCH_REM);
}
