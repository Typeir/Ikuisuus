/**
 * @fileoverview TreesSpellConstant tests
 * @description Checks both constants against the artifact text.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/prose/TreesSpellConstant
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { TreesSpellConstant } from '@/modules/labs-trees/presentation/components/prose/TreesSpellConstant';

describe('TreesSpellConstant', () => {
  it('renders the side mean and the cast growth as the artifact does', () => {
    expect(
      render(<TreesSpellConstant name='sideMean' />).container.textContent,
    ).toBe('-0.8');
    expect(
      render(<TreesSpellConstant name='perCharLevel' />).container.textContent,
    ).toBe('1.16');
  });
});
