/**
 * @fileoverview Theme enum - supported UI color themes.
 * @description Enum of supported color themes
 *
 * @version 2.0.0
 * @author Typeir
 * @since 2026-01-17
 *
 * @example
 * ```typescript
 * import { Theme } from '@/lib/constants/themes';
 *
 * const currentTheme: Theme = Theme.Dark;
 * document.documentElement.setAttribute('data-theme', currentTheme);
 * ```
 * @module lib/constants/themes
 */

/** Values of the `data-theme` attribute. */
export enum Theme {
  Dark = 'dark',
  Light = 'light',
}
