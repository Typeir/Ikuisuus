/**
 * @fileoverview Locale-enforcing middleware.
 * @description Forces all non-API/non-asset requests into locale-prefixed URLs using next-intl.
 *
 * @version 1.0.0
 * @author Typeir
 * @since 2026-01-17
 * @module src/middleware
 */

import createMiddleware from 'next-intl/middleware';
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { LIBRARY_SEGMENT, MAIN_INDEX_SLUG } from './lib/constants/content';
import { routing } from './i18n/routing';
import { LABS_PATH_HEADER, SESSION_COOKIE } from './lib/auth/sessionCookie';

const intlMiddleware = createMiddleware(routing);

/**
 * Route segment below the locale that only an admin may open
 *
 * @type {string}
 */
const LABS_SEGMENT = 'labs';

/** Runs the middleware on page paths only, not on API routes, Next.js internals or files. */
export const config = {
  matcher: '/((?!api|trpc|_next|_vercel|.*\\..*).*)',
};

/**
 * Determine whether a path segment looks like a locale code.
 *
 * @param {string} segment - First URL segment (e.g. "en", "es", "pt-BR")
 * @returns {boolean} True if the segment matches a locale-like format
 */

/**
 * Build a new pathname by replacing the first segment with the provided value.
 *
 * @param {string[]} parts - Path segments excluding empty segments (e.g. ["fr","whatever"])
 * @param {string} replacement - Replacement first segment (e.g. "en")
 * @returns {string} Canonical pathname starting with "/"
 */
const replaceFirstSegment = (parts: string[], replacement: string): string => {
  const rest = parts.slice(1).join('/');
  return rest ? `/${replacement}/${rest}` : `/${replacement}`;
};

/**
 * Strips a trailing index segment from library paths
 *
 * @param {string[]} parts - Path segments, empty segments excluded
 * @returns {string | null} Canonical pathname, or null when already canonical
 */
const canonicalIndexPath = (parts: string[]): string | null => {
  if (parts.length < 3) return null;
  if (parts[1] !== LIBRARY_SEGMENT) return null;
  const leaf = parts[parts.length - 1];
  const isMain = leaf === MAIN_INDEX_SLUG;
  const isNamed = parts.length >= 4 && leaf === parts[parts.length - 2];
  if (!isMain && !isNamed) return null;
  return `/${parts.slice(0, -1).join('/')}`;
};

/**
 * Builds the login path for a labs request that carries no session cookie
 *
 * @param {NextRequest} req - Incoming request
 * @param {string[]} parts - Path segments, empty segments excluded
 * @returns {string | null} Login pathname with its query, or null when the request may pass
 */
const labsLoginPath = (req: NextRequest, parts: string[]): string | null => {
  if (parts[1] !== LABS_SEGMENT) return null;
  if (req.cookies.get(SESSION_COOKIE)?.value) return null;
  const next = encodeURIComponent(`/${parts.join('/')}`);
  return `/${parts[0]}/login?next=${next}`;
};

/**
 * Next.js middleware entry point.
 *
 * @param {NextRequest} req - Incoming request
 * @returns {Response} Redirect response or next-intl middleware response
 */
export default function middleware(req: NextRequest): Response {
  const { pathname } = req.nextUrl;
  const parts = pathname.split('/').filter(Boolean);

  const first = parts[0] ?? '';
  const defaultLocale = routing.defaultLocale;

  /**
   * Whitelist checked only for the first path segment.
   */
  const topLevelWhitelist = new Set<string>([...routing.locales]);

  if (!first) {
    const url = req.nextUrl.clone();
    url.pathname = `/${defaultLocale}`;
    return NextResponse.redirect(url, 308);
  }

  if (!topLevelWhitelist.has(first)) {
    const url = req.nextUrl.clone();
    url.pathname = replaceFirstSegment(parts, defaultLocale);
    return NextResponse.redirect(url, 308);
  }

  const login = labsLoginPath(req, parts);
  if (login) {
    return NextResponse.redirect(new URL(login, req.nextUrl), 307);
  }

  const canonical = canonicalIndexPath(parts);
  if (canonical) {
    const url = req.nextUrl.clone();
    url.pathname = canonical;
    return NextResponse.redirect(url, 308);
  }

  if (parts[1] === LABS_SEGMENT) req.headers.set(LABS_PATH_HEADER, pathname);

  return intlMiddleware(req);
}
