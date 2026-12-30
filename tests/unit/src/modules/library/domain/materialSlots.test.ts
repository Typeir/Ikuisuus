/**
 * @fileoverview Tests for the material slot schema.
 * @module tests/unit/src/modules/library/domain/materialSlots.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-29
 */

import {
  MATERIAL_SLOT_NAMES,
  MATERIAL_SLOTS,
} from '@/modules/library/domain/materialSlots';
import {
  SLOT_HOSTS,
  SLOT_NAME_BY_ELEMENT,
} from '@/modules/library/domain/slots';
import { describe, expect, it } from 'vitest';

describe('MATERIAL_SLOTS', () => {
  it('lists the slots in display order', () => {
    expect(MATERIAL_SLOT_NAMES).toEqual([
      'quality',
      'availability',
      'burden',
      'price',
    ]);
  });

  it('is the schema of the Material host', () => {
    expect(SLOT_HOSTS.Material).toBe(MATERIAL_SLOTS);
  });

  it('leaves the Material element name to the host', () => {
    expect(SLOT_NAME_BY_ELEMENT.Material).toBeUndefined();
    expect(SLOT_NAME_BY_ELEMENT.MadeOf).toBe('material');
    expect(SLOT_NAME_BY_ELEMENT.Availability).toBe('availability');
  });
});
