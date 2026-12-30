/**
 * @fileoverview Tests the declared grants.
 *
 * @module tests/unit/scripts/metadata/vocationGrants.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { declaredGrants } from '@scripts/metadata/vocationGrants';
import { describe, expect, it } from 'vitest';

describe('declaredGrants', () => {
  it('reads the map in either spelling', () => {
    const map = { Rage: ['weapon:martial'] };
    expect(declaredGrants({ grants: map })).toBe(map);
    expect(declaredGrants({ Grants: map })).toBe(map);
  });

  it('ignores a list and an absent key', () => {
    expect(declaredGrants({ grants: ['weapon:martial'] })).toBeUndefined();
    expect(declaredGrants({})).toBeUndefined();
  });
});
