/**
 * @fileoverview Tests for the material entity.
 * @module tests/unit/lib/db/orm/entities/MaterialEntity
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-29
 */

import { MaterialEntity } from '@/lib/db/orm/entities/MaterialEntity';
import { describe, expect, it } from 'vitest';

describe('MaterialEntity', () => {
  it('starts with empty array fields', () => {
    const entity = new MaterialEntity();

    expect(entity).toBeInstanceOf(MaterialEntity);
    expect(entity.forms).toEqual([]);
    expect(entity.tags).toEqual([]);
  });

  it('accepts scalar field assignments', () => {
    const entity = new MaterialEntity();
    entity.locale = 'en';
    entity.slug = 'test-material';
    entity.title = 'Test Material';
    entity.quality = 'superior';
    entity.weightPer = 5;

    expect(entity.slug).toBe('test-material');
    expect(entity.quality).toBe('superior');
    expect(entity.weightPer).toBe(5);
  });
});
