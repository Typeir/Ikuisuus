/**
 * @fileoverview Tests the rule rejecting unknown and miscased damage types.
 * @module tests/application/rules/diceDamageType.test
 */
import { describe, expect, it } from 'vitest';

import { applyFixes } from '../../../src/application/applyFixes.ts';
import { diceDamageType } from '../../../src/application/rules/diceDamageType.ts';
import { lintBody } from '../../helpers/fixture.ts';

describe('diceDamageType', () => {
  it('rejects a type outside the vocabulary and accepts a known or absent one', () => {
    const diagnostics = lintBody('[% 2d6 magical %] [% 2d6 fire %] [% 2d6 +1 %]', diceDamageType);
    expect(diagnostics).toHaveLength(1);
    expect(diagnostics[0]?.severity).toBe('error');
    expect(diagnostics[0]?.fix).toBeUndefined();
  });

  it('warns about casing and lowercases the type', () => {
    const body = 'Deals [% 2d6 +1 Fire %].';
    const diagnostics = lintBody(body, diceDamageType);
    expect(diagnostics[0]?.severity).toBe('warning');
    expect(applyFixes(body, diagnostics).text).toBe('Deals [% 2d6 +1 fire %].');
  });
});
