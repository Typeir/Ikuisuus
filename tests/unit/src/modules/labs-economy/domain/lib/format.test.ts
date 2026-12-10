/**
 * @fileoverview Unit tests for the named tick formats.
 *
 * @module tests/unit/src/modules/labs-economy/domain/lib/format.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { formatOr, formatter } from '@/modules/labs-economy/domain/lib/format';

describe('formatter', () => {
  it.each([
    ['coin', 0.05, '5 cp'],
    ['num0', 1234.5, '1,235'],
    ['num1', 1.25, '1.3'],
    ['num2', 0.125, '0.13'],
    ['sp', 2, '2 sp'],
    ['h', 8, '8 h'],
    ['mystery', 3, '3'],
  ])('formats with %s', (name, v, out) => {
    expect(formatter(name)?.(v)).toBe(out);
  });

  it('returns undefined when no format is named', () => {
    expect(formatter(undefined)).toBeUndefined();
  });

  it('uses a fixed name for a listed value', () => {
    const f = formatter('num2', { 1: 'all' });
    expect(f?.(1)).toBe('all');
    expect(f?.(0.5)).toBe('0.5');
  });

  it('falls back to String in formatOr', () => {
    expect(formatOr(undefined)(0.5)).toBe('0.5');
    expect(formatOr('sp')(3)).toBe('3 sp');
  });
});
