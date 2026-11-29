/**
 * @fileoverview Tests conversion between offsets and positions.
 * @module tests/application/positions.test
 */
import { describe, expect, it } from 'vitest';

import { lineStarts, offsetAt, positionAt } from '../../src/application/positions.ts';

describe('positions', () => {
  const text = 'ab\r\ncd\n\nef';
  const starts = lineStarts(text);

  it('lists line starts', () => {
    expect(starts).toEqual([0, 4, 7, 8]);
  });

  it('converts offsets to positions and back', () => {
    for (let offset = 0; offset <= text.length; offset += 1) expect(offsetAt(starts, positionAt(starts, offset))).toBe(offset);
    expect(positionAt(starts, 5)).toEqual({ line: 1, character: 1 });
  });
});
