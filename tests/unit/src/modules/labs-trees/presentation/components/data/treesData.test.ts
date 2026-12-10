/**
 * @fileoverview treesData tests
 * @description Checks that every data element renders nothing.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/data/treesData
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { describe, expect, it } from 'vitest';

import {
  DATA_ELEMENTS,
  DataElement,
  dataComponents,
} from '@/modules/labs-trees/presentation/components/data/treesData';

describe('dataComponents', () => {
  it('maps every data element to the empty renderer', () => {
    expect(Object.keys(dataComponents)).toEqual([...DATA_ELEMENTS]);
    expect(Object.values(dataComponents).every((c) => c === DataElement)).toBe(
      true,
    );
    expect(DataElement()).toBeNull();
  });
});
