/**
 * @fileoverview Serves material item metadata as JSON.
 * @description Next.js API route returning material item metadata from the content
 * adapter.
 *
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-29
 *
 * @requires next/server
 * @requires @/lib/db/content
 *
 * @example
 * ```typescript
 * // Fetch English materials
 * const response = await fetch('/api/materials?locale=en');
 * const materials = await response.json();
 * ```
 * @module src/app/api/materials/route
 */
import { materialRepository } from '@/lib/db/content/repositories/materialRepository';
import { logger } from '@/lib/logging/logger';
import { NextResponse } from 'next/server';

const log = logger.child({ module: 'API:Materials' });

/**
 * GET /api/materials
 *
 * Returns array of material item metadata from the content repository.
 *
 * @param {Request} req - Next.js request object
 * @returns {NextResponse} JSON array of material objects
 *
 * @example
 * fetch('/api/materials?locale=en')
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const locale = searchParams.get('locale') || 'en';

  try {
    const materials = await materialRepository.list(locale);
    return NextResponse.json(materials);
  } catch (error) {
    log.error('Error loading material metadata', {
      error: error instanceof Error ? error.message : String(error),
      locale,
    });
    return NextResponse.json(
      { error: 'Failed to load materials' },
      { status: 500 },
    );
  }
}
