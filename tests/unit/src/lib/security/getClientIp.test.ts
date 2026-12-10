/**
 * @fileoverview Tests for the client address taken from proxy headers.
 *
 * @module tests/unit/src/lib/security/getClientIp.test
 * @version 2.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { getClientIp } from '@/lib/security/getClientIp';
import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';

/**
 * Creates a request with the given headers.
 *
 * @param {Record<string, string>} headers - Header map
 * @returns {NextRequest} The request
 */
function makeReq(headers: Record<string, string>): NextRequest {
  return new NextRequest('http://example.test/', { headers });
}

describe('getClientIp', () => {
  it('takes the rightmost x-forwarded-for hop, which the nearest proxy wrote', () => {
    const req = makeReq({ 'x-forwarded-for': '203.0.113.4, 198.51.100.8' });
    expect(getClientIp(req)).toBe('198.51.100.8');
  });

  it('falls back to x-real-ip', () => {
    const req = makeReq({ 'x-real-ip': '10.0.0.1' });
    expect(getClientIp(req)).toBe('10.0.0.1');
  });

  it('returns unknown when no address header is present', () => {
    expect(getClientIp(makeReq({}))).toBe('unknown');
  });

  it('prefers x-forwarded-for over x-real-ip', () => {
    const req = makeReq({
      'x-forwarded-for': '203.0.113.4',
      'x-real-ip': '10.0.0.1',
    });
    expect(getClientIp(req)).toBe('203.0.113.4');
  });

  it('trims the hop and skips empty trailing hops', () => {
    const req = makeReq({ 'x-forwarded-for': ' 203.0.113.4 , 198.51.100.8 , ' });
    expect(getClientIp(req)).toBe('198.51.100.8');
  });

  it('prefers cf-connecting-ip over every other header', () => {
    const req = makeReq({
      'cf-connecting-ip': ' 192.0.2.44 ',
      'x-forwarded-for': '203.0.113.4, 198.51.100.8',
      'x-real-ip': '10.0.0.1',
    });
    expect(getClientIp(req)).toBe('192.0.2.44');
  });

  it('ignores a blank cf-connecting-ip and a forwarded list of only commas', () => {
    const req = makeReq({
      'cf-connecting-ip': '  ',
      'x-forwarded-for': ' , ',
      'x-real-ip': ' 10.0.0.2 ',
    });
    expect(getClientIp(req)).toBe('10.0.0.2');
  });

  it('never returns a client-prepended leftmost hop', () => {
    const req = makeReq({
      'x-forwarded-for': '6.6.6.6, 7.7.7.7, 198.51.100.8',
    });
    expect(getClientIp(req)).toBe('198.51.100.8');
  });
});
