/**
 * Theme Changed Event
 *
 * @fileoverview Dispatches `ik:theme-changed` on `window` whenever the
 * persisted theme changes, after mount.
 *
 * @module app/[locale]/utils/useThemeChangedEvent
 * @version 1.0.0
 * @author Typeir
 * @since 2026-08-29
 */

'use client';

import { useMounted } from '@/lib/hooks/useMounted';
import { useThemeState } from '@/lib/context/PersistentUiContext';
import { useEffect } from 'react';

/**
 * Broadcasts the current theme as a `CustomEvent` with `detail.theme`.
 */
export function useThemeChangedEvent(): void {
  const { theme } = useThemeState();
  const mounted = useMounted();

  useEffect(() => {
    if (!mounted) return;
    window.dispatchEvent(
      new CustomEvent('ik:theme-changed', { detail: { theme } }),
    );
  }, [theme, mounted]);
}
