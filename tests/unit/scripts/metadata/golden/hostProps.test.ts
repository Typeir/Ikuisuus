/**
 * @fileoverview Tests the slot check.
 *
 * @module tests/unit/scripts/metadata/golden/hostProps.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { isSlot, isUnknownSlot } from '@scripts/metadata/golden/hostProps';
import { describe, expect, it } from 'vitest';

describe('host props', () => {
  it('reads slots from the schema', () => {
    expect(isSlot('Spell', 'range')).toBe(true);
    expect(isSlot('Feature', 'range')).toBe(false);
    expect(isSlot('Row', 'range')).toBe(false);
  });

  it('refuses an attribute that is neither slot nor prop', () => {
    expect(isUnknownSlot('Feature', 'range')).toBe(true);
    expect(isUnknownSlot('Feature', 'collapsible')).toBe(false);
    expect(isUnknownSlot('Feature', 'data-x')).toBe(false);
  });

  it('leaves components without slots alone', () => {
    expect(isUnknownSlot('Row', 'anything')).toBe(false);
  });
});
