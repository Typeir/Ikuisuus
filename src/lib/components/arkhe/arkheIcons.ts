/**
 * @fileoverview Icon set handed to Arkhé, keyed by Lucide name.
 * @module lib/components/arkhe/arkheIcons
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import arrow from '@/lib/components/icon/icons/arrow.svg';
import hamburger from '@/lib/components/icon/icons/hamburger.svg';
import { LUCIDE_ICONS, type IconComponent } from '@arkhe/react';

/** Icons by Lucide name, as Arkhé's provider takes them. */
export type ArkheIconSet = Readonly<Record<string, IconComponent>>;

/**
 * Converts a Lucide export name to its kebab-case icon name.
 *
 * @param {string} exportName - PascalCase export, such as `Trash2`.
 * @returns {string} Lucide name, such as `trash-2`.
 */
export function lucideName(exportName: string): string {
  return exportName
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Za-z])([0-9])/g, '$1-$2')
    .toLowerCase();
}

/**
 * Keys Lucide components by their Lucide names, so Arkhé's `icon` props can name them.
 *
 * @param {Readonly<Record<string, IconComponent>>} icons - Lucide components by export name.
 * @returns {ArkheIconSet} The same components by Lucide name.
 */
export function lucideIconSet(
  icons: Readonly<Record<string, IconComponent>>,
): ArkheIconSet {
  return Object.fromEntries(
    Object.entries(icons).map(([exportName, icon]) => [
      lucideName(exportName),
      icon,
    ]),
  );
}

/** Arkhé's Lucide map plus the SVGR `arrow` and `hamburger` icons. */
export const ARKHE_ICONS: ArkheIconSet = {
  ...LUCIDE_ICONS,
  arrow,
  hamburger,
};
