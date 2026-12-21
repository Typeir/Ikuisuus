/**
 * @fileoverview Lists the OG cards of every library page.
 *
 * @module lib/seo/og/cardParams
 * @version 2.0.0
 * @author Typeir
 * @since 2026-11-28
 */

import { generateLibraryStaticParams } from '@/modules/library/application/use-cases';
import type { OgCardParams } from './ogPath';

/**
 * Lists the card params of every library page.
 *
 * @returns {Promise<OgCardParams[]>} One entry per library route, in content order.
 */
export async function listOgCardParams(): Promise<OgCardParams[]> {
  return generateLibraryStaticParams();
}
