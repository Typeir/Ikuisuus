/**
 * @fileoverview Tests the rule rejecting malformed keyword blocks.
 * @module tests/application/rules/keywordMalformed.test
 */
import { describe, expect, it } from 'vitest';

import { keywordMalformed } from '../../../src/application/rules/keywordMalformed.ts';
import { lintBody } from '../../helpers/fixture.ts';

describe('keywordMalformed', () => {
  it('rejects a block without the kw marker and one with an empty override', () => {
    expect(lintBody('A [# condition:blinded #] and [# kw:blinded; #].', keywordMalformed)).toHaveLength(2);
  });

  it('accepts a well-formed block', () => {
    expect(lintBody('A [# kw:condition:blinded #].', keywordMalformed)).toEqual([]);
  });
});
