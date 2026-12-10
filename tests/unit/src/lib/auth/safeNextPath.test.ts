/**
 * @fileoverview Tests for the post-login destination check.
 * @description Feeds absolute, protocol-relative, backslash, scheme and encoded destinations.
 *
 * @module tests/unit/src/lib/auth/safeNextPath.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { safeNextPath } from '@/lib/auth/safeNextPath';
import { describe, expect, it } from 'vitest';

/**
 * Destination used when the request is refused.
 *
 * @type {string}
 */
const FALLBACK = '/en/labs';

describe('safeNextPath', () => {
  it('falls back when nothing is requested', () => {
    expect(safeNextPath(null, FALLBACK)).toBe(FALLBACK);
    expect(safeNextPath(undefined, FALLBACK)).toBe(FALLBACK);
    expect(safeNextPath('', FALLBACK)).toBe(FALLBACK);
  });

  it('keeps a same-site path with its query and hash', () => {
    expect(safeNextPath('/en/labs/trees?x=1&y=2#top', FALLBACK)).toBe(
      '/en/labs/trees?x=1&y=2#top',
    );
  });

  it('normalises dot segments inside the site', () => {
    expect(safeNextPath('/en/labs/../library', FALLBACK)).toBe('/en/library');
  });

  it('refuses absolute URLs', () => {
    for (const next of [
      'https://evil.example/',
      'http://localhost/en',
      'HTTPS://evil.example',
    ]) {
      expect(safeNextPath(next, FALLBACK)).toBe(FALLBACK);
    }
  });

  it('refuses protocol-relative and backslash hosts', () => {
    for (const next of ['//evil.example', '/\\evil.example', '//', '/\\']) {
      expect(safeNextPath(next, FALLBACK)).toBe(FALLBACK);
    }
  });

  it('refuses script and other schemes', () => {
    for (const next of [
      'javascript:alert(1)',
      'data:text/html,x',
      'mailto:a@example.test',
      ' /en/labs',
    ]) {
      expect(safeNextPath(next, FALLBACK)).toBe(FALLBACK);
    }
  });

  it('refuses control characters that the URL parser strips into a host', () => {
    for (const next of [
      '/\t/evil.example',
      '/\n/evil.example',
      '/\r\\evil.example',
    ]) {
      expect(safeNextPath(next, FALLBACK)).toBe(FALLBACK);
    }
  });

  it('falls back when stripping control characters leaves no host to parse', () => {
    for (const next of ['/\t/', '/\n\\', '/\r/\t']) {
      expect(safeNextPath(next, FALLBACK)).toBe(FALLBACK);
    }
  });

  it('keeps encoded slashes encoded, so they stay a path', () => {
    expect(safeNextPath('/%2F%2Fevil.example', FALLBACK)).toBe(
      '/%2F%2Fevil.example',
    );
    expect(safeNextPath('/%5Cevil.example', FALLBACK)).toBe('/%5Cevil.example');
  });

  it('refuses dot segments that normalise into a protocol-relative path', () => {
    for (const next of [
      '/.//evil.com',
      '/..//evil.com',
      '/%2e//evil.com',
      '/%2E%2E//evil.com',
      '/./\\evil.com',
      '/a/..//evil.com',
      '/a/b/../..//evil.com',
      '/.\\/evil.com',
      '/%2e/%2e//evil.com',
    ]) {
      expect(safeNextPath(next, FALLBACK)).toBe(FALLBACK);
    }
  });

  it('keeps a double slash that stays after the first segment', () => {
    expect(safeNextPath('/en//labs', FALLBACK)).toBe('/en//labs');
  });

  it('returns a path that starts with exactly one slash for same-site input', () => {
    for (const next of ['/en', '/en/labs?next=//x', '/a#//b']) {
      expect(safeNextPath(next, FALLBACK)).toMatch(/^\/(?![/\\])/);
    }
  });
});
