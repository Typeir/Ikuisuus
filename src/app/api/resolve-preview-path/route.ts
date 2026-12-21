/**
 * @fileoverview Preview Path API Route
 * @description Resolves a PreviewKind + slug into a library content path.
 *
 * @module app/api/resolve-preview-path/route
 * @version 2.0.0
 * @author Typeir
 * @since 2026-07-20
 */

import {
  CONTENT_SUBDIRS,
  type ContentKind,
} from '@/lib/constants/contentPaths';
import { NextResponse } from 'next/server';

/**
 * Reads kind and slug out of a parsed request body.
 *
 * @param {unknown} body - Parsed JSON body of any shape
 * @returns {{ kind: string; slug: string } | null} Both values when each is a non-empty string, else null
 */
function readRequest(body: unknown): { kind: string; slug: string } | null {
  if (typeof body !== 'object' || body === null) return null;
  const { kind, slug } = body as { kind?: unknown; slug?: unknown };
  if (typeof kind !== 'string' || typeof slug !== 'string') return null;
  return kind && slug ? { kind, slug } : null;
}

/**
 * Resolves a preview kind and slug to a library content path.
 *
 * @param {Request} req - POST request with a JSON body of kind and slug
 * @returns {Promise<NextResponse>} The path, or a 400 for a malformed body or an unknown kind
 */
export async function POST(req: Request) {
  const request = readRequest(await req.json().catch(() => null));
  if (!request)
    return NextResponse.json(
      { error: 'kind and slug required' },
      { status: 400 },
    );
  const { kind, slug } = request;
  const prefix = Object.hasOwn(CONTENT_SUBDIRS, kind)
    ? CONTENT_SUBDIRS[kind as ContentKind]
    : undefined;
  if (!prefix)
    return NextResponse.json(
      { error: `Unknown kind: ${kind}` },
      { status: 400 },
    );
  return NextResponse.json({ path: `${prefix}/${slug}` });
}
