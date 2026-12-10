/**
 * @fileoverview Request builders and Set-Cookie parsing for the auth security suite.
 * @description Builds same-origin browser requests, Bearer requests and reads cookie attributes.
 *
 * @module tests/integration/src/lib/db/auth/support/authRequests
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { CSRF_COOKIE, CSRF_HEADER } from '@/lib/auth/sessionCookie';
import { NextRequest } from 'next/server';

/**
 * Host of the site under test.
 *
 * @type {string}
 */
export const TEST_HOST = 'example.test';

/**
 * Origin of the site under test.
 *
 * @type {string}
 */
export const TEST_ORIGIN = `https://${TEST_HOST}`;

/**
 * CSRF token the browser builders send in cookie and header.
 *
 * @type {string}
 */
export const TEST_CSRF = 'test-csrf-token-value';

/**
 * Options of a browser request.
 *
 * @property {string} [method] - HTTP method
 * @property {unknown} [json] - Body to send as JSON
 * @property {string} [rawBody] - Body to send verbatim
 * @property {Record<string, string | null>} [cookies] - Cookies to send, or null to leave one out
 * @property {Record<string, string | null>} [headers] - Headers to add, or null to remove
 */
export interface BrowserRequestOptions {
  method?: string;
  json?: unknown;
  rawBody?: string;
  cookies?: Record<string, string | null>;
  headers?: Record<string, string | null>;
}

/**
 * Builds a request a same-origin page would send, with matching CSRF cookie and header.
 *
 * @param {string} path - Path of the route
 * @param {BrowserRequestOptions} [options] - Method, body, cookies and header overrides
 * @returns {NextRequest} The request
 */
export function browserRequest(
  path: string,
  options: BrowserRequestOptions = {},
): NextRequest {
  const cookies = { [CSRF_COOKIE]: TEST_CSRF, ...options.cookies };
  const headers = new Headers({
    host: TEST_HOST,
    origin: TEST_ORIGIN,
    'sec-fetch-site': 'same-origin',
    'content-type': 'application/json',
    'x-forwarded-for': '198.51.100.7',
    [CSRF_HEADER]: TEST_CSRF,
    cookie: Object.entries(cookies)
      .filter(([, value]) => value !== null)
      .map(([name, value]) => `${name}=${value}`)
      .join('; '),
  });
  for (const [name, value] of Object.entries(options.headers ?? {})) {
    if (value === null) headers.delete(name);
    else headers.set(name, value);
  }
  const body =
    options.rawBody ??
    (options.json === undefined ? undefined : JSON.stringify(options.json));
  return new NextRequest(`${TEST_ORIGIN}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body,
  });
}

/**
 * Builds a request of a Bearer client.
 *
 * @param {string} path - Path of the route
 * @param {string | null} token - Session token, or null for none
 * @param {BrowserRequestOptions} [options] - Method, body and extra headers
 * @returns {NextRequest} The request
 */
export function bearerRequest(
  path: string,
  token: string | null,
  options: BrowserRequestOptions = {},
): NextRequest {
  const headers = new Headers({
    'content-type': 'application/json',
    'x-forwarded-for': '198.51.100.7',
  });
  if (token !== null) headers.set('authorization', `Bearer ${token}`);
  for (const [name, value] of Object.entries(options.headers ?? {})) {
    if (value === null) headers.delete(name);
    else headers.set(name, value);
  }
  const body =
    options.rawBody ??
    (options.json === undefined ? undefined : JSON.stringify(options.json));
  return new NextRequest(`${TEST_ORIGIN}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body,
  });
}

/**
 * One parsed Set-Cookie header.
 *
 * @property {string} name - Cookie name
 * @property {string} value - Cookie value
 * @property {Map<string, string>} attributes - Attributes by lower-case name, flags map to an empty string
 */
export interface ParsedCookie {
  name: string;
  value: string;
  attributes: Map<string, string>;
}

/**
 * Parses every Set-Cookie header of a response.
 *
 * @param {Response} response - Response to read
 * @returns {ParsedCookie[]} The cookies in order
 */
export function setCookies(response: Response): ParsedCookie[] {
  return response.headers.getSetCookie().map((line) => {
    const [pair, ...rest] = line.split(';').map((part) => part.trim());
    const split = pair.indexOf('=');
    const attributes = new Map(
      rest.map((part) => {
        const at = part.indexOf('=');
        return at === -1
          ? [part.toLowerCase(), '']
          : [part.slice(0, at).toLowerCase(), part.slice(at + 1)];
      }),
    );
    return {
      name: pair.slice(0, split),
      value: pair.slice(split + 1),
      attributes,
    };
  });
}

/**
 * Finds one cookie a response sets.
 *
 * @param {Response} response - Response to read
 * @param {string} name - Cookie name
 * @returns {ParsedCookie | undefined} The cookie, if set
 */
export function cookieOf(
  response: Response,
  name: string,
): ParsedCookie | undefined {
  return setCookies(response).find((cookie) => cookie.name === name);
}
