/**
 * @fileoverview Affixes Index API Route
 * @description Returns a lightweight index of all heroic awakening affixes with their wiki links.
 *
 * @module app/api/affixes/index/route
 * @version 1.0.0
 * @author Typeir
 * @since 2026-01-17
 *
 * @route GET /api/affixes/index
 * @query locale {string} - Locale code (e.g., 'en').
 * @returns {Object[]} Array of affix entries with slug, title, and link
 *
 * @example
 * // Request: GET /api/affixes/index?locale=en
 * // Response:
 * [
 *   { slug: "bloodthirsty", title: "Bloodthirsty", link: "/library/rules/heroic-awakening/bloodthirsty" },
 *   { slug: "championed", title: "Championed", link: "/library/rules/heroic-awakening/championed" },
 *   ...
 * ]
 */

import { HeroicAffix } from '@/modules/encounter-planner/domain/storage/encounterStorageKeys';
import { logger } from '@/lib/logging/logger';
import { NextRequest, NextResponse } from 'next/server';

const log = logger.child({ module: 'API:Affixes:Index' });

/**
 * Returns every heroic awakening affix.
 *
 * @param {NextRequest} request - Request with an optional `locale` query param
 * @returns {Promise<NextResponse>} Affix list, or 500 on failure
 */
export async function GET(request: NextRequest) {
  try {
    const locale = request.nextUrl.searchParams.get('locale') || 'en';

    const affixes = Object.values(HeroicAffix).map(title => {
      const slug = title.toLowerCase();
      return {
        slug,
        title,
        link: `/library/rules/heroic-awakening/${slug}`,
      };
    });

    return NextResponse.json(affixes);
  } catch (error) {
    log.error('Error loading affix index', {
      error: error instanceof Error ? error.message : String(error),
      locale: request.nextUrl.searchParams.get('locale') || 'en'
    });
    return NextResponse.json({ error: 'Failed to load affix index' }, { status: 500 });
  }
}
