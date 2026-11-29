/**
 * @fileoverview Tests the rule rejecting malformed unit blocks.
 * @module tests/application/rules/unitMalformed.test
 */
import { describe, expect, it } from 'vitest';

import { unitMalformed } from '../../../src/application/rules/unitMalformed.ts';
import { lintBody } from '../../helpers/fixture.ts';

describe('unitMalformed', () => {
  it('rejects unknown units and plural forms', () => {
    expect(lintBody('[= 2 burdens =] [= 20 hit points =] [= 6 stride;ADJ =] [= 1/2 league =]', unitMalformed)).toHaveLength(2);
  });
});
