/**
 * @fileoverview Validates the post-login destination against open redirects.
 *
 * @module lib/auth/safeNextPath
 * @version 1.1.0
 * @author Typeir
 * @since 2026-12-09
 */

/**
 * Origin used only to parse a relative path.
 *
 * @type {string}
 */
const PARSE_BASE = 'http://localhost';

/**
 * Returns a destination only when it is a path on this site.
 *
 * @param {string | null | undefined} next - Requested destination
 * @param {string} fallback - Path to use when the request is unsafe or absent
 * @returns {string} A same-site path with its query and hash
 */
export function safeNextPath(
  next: string | null | undefined,
  fallback: string,
): string {
  if (!next || !next.startsWith('/') || /^\/[/\\]/.test(next)) return fallback;
  if (!URL.canParse(next, PARSE_BASE)) return fallback;

  const url = new URL(next, PARSE_BASE);
  if (url.origin !== PARSE_BASE) return fallback;
  if (/^[/\\]{2}/.test(url.pathname)) return fallback;
  return `${url.pathname}${url.search}${url.hash}`;
}
