/**
 * @fileoverview Tests that each grammar rule has a printed form.
 *
 * @module tests/unit/scripts/metadata/consistency/templates.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { TEMPLATES } from '@scripts/metadata/consistency/templates';
import { describe, expect, it } from 'vitest';

describe('TEMPLATES', () => {
  it('names every grammar rule', () => {
    expect(Object.keys(TEMPLATES).sort()).toEqual([
      'adjustment',
      'briefly',
      'failing',
      'overcast',
      'resist',
      'save',
      'saving',
      'sway',
    ]);
  });
});
