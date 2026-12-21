/**
 * @fileoverview Serves a placeholder picture for a library image that has no file.
 *
 * @module src/app/library/images/[...path]/route
 * @version 1.0.0
 * @author Typeir
 * @since 2026-11-28
 *
 * @example
 * ```
 * GET /library/images/monsters/albedo.sheet.webp   (no such file in public/)
 * → 200 image/webp, x-ik-placeholder: sheet
 * ```
 */

import { publicFilePath, resolvePlaceholder } from '@/lib/images/placeholder';
import { readFile } from 'fs/promises';
import path from 'path';

/** Image extensions that may receive a placeholder. */
const IMAGE_EXTENSION = /\.(webp|png|jpe?g)$/i;

/** Cache-Control header value. */
const CACHE_CONTROL = 'public, max-age=0, must-revalidate';

/** Response header naming the placeholder that was served. */
const PLACEHOLDER_HEADER = 'x-ik-placeholder';

/**
 * Route params resolved from the URL path.
 *
 * @interface RouteParams
 * @property {string[]} path - Path segments below `/library/images`.
 */
interface RouteParams {
  path: string[];
}

/**
 * Builds the 404 response.
 *
 * @returns {Response} Empty 404 response.
 */
function notFound(): Response {
  return new Response(null, { status: 404 });
}

/**
 * Serves the placeholder for a missing library image.
 *
 * @param {Request} _req - Incoming request, unused.
 * @param {{ params: Promise<RouteParams> }} context - Next.js route context.
 * @returns {Promise<Response>} Placeholder `.webp`, or 404 for a non-image path or when no placeholder exists.
 */
export async function GET(
  _req: Request,
  context: { params: Promise<RouteParams> },
): Promise<Response> {
  const { path: segments } = await context.params;
  const publicPath = `/library/images/${segments.join('/')}`;
  if (!IMAGE_EXTENSION.test(publicPath)) return notFound();

  const placeholder = await resolvePlaceholder(publicPath);
  if (!placeholder) return notFound();

  const bytes = await readFile(publicFilePath(placeholder));
  return new Response(new Uint8Array(bytes), {
    headers: {
      'Content-Type': 'image/webp',
      'Cache-Control': CACHE_CONTROL,
      [PLACEHOLDER_HEADER]: path.posix.basename(placeholder, '.webp'),
    },
  });
}
