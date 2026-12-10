/**
 * @fileoverview Component map for labs MDX pages.
 * @description Starts from the library map, so keywords, dice and units render as they do in the library; each lab adds its own components here.
 *
 * @module modules/labs/presentation/labsComponents
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import libraryComponents from '@/modules/library/presentation/components';
import { economyComponents } from '@/modules/labs-economy/presentation/economyComponents';
import { treesComponents } from '@/modules/labs-trees/presentation/treesComponents';
import { proseComponents } from './prose/Prose';

/**
 * Components a labs MDX page may use by name.
 *
 * @type {Record<string, unknown>}
 */
export const labsComponents: Record<string, unknown> = {
  ...libraryComponents,
  ...proseComponents,
  ...economyComponents,
  ...treesComponents,
};
