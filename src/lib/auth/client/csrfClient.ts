/**
 * @fileoverview Browser helpers for the cookie session routes.
 *
 * @module lib/auth/client/csrfClient
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { CSRF_HEADER } from '../sessionCookie';

/**
 * Route that issues the CSRF cookie and token.
 *
 * @type {string}
 */
export const CSRF_ROUTE = '/api/auth/csrf';

/**
 * Route that opens and closes the cookie session.
 *
 * @type {string}
 */
export const SESSION_ROUTE = '/api/auth/session';

/**
 * Loads a path with a full navigation, so no cached page survives.
 *
 * @param {string} path - Same-site path to load
 * @returns {void}
 */
export function loadPage(path: string): void {
  window.location.assign(path);
}

/**
 * Fetches a CSRF token, then sends the request with it.
 *
 * @param {string} url - Same-origin route to call
 * @param {RequestInit} init - Request options without the token header
 * @returns {Promise<Response>} The response of the guarded request
 */
export async function fetchWithCsrf(
  url: string,
  init: RequestInit,
): Promise<Response> {
  const issued = await fetch(CSRF_ROUTE, {
    credentials: 'same-origin',
    cache: 'no-store',
  });
  if (!issued.ok) return issued;

  const { token } = (await issued.json()) as { token: string };
  const headers = new Headers(init.headers);
  headers.set(CSRF_HEADER, token);
  return fetch(url, { ...init, headers, credentials: 'same-origin' });
}
