/**
 * @fileoverview Tests the rule rejecting malformed dice blocks.
 * @module tests/application/rules/diceMalformed.test
 */
import { describe, expect, it } from 'vitest';

import { diceMalformed } from '../../../src/application/rules/diceMalformed.ts';
import { lintBody } from '../../helpers/fixture.ts';

describe('diceMalformed', () => {
  it('rejects a block that does not start with dice', () => {
    expect(lintBody('[% fire 2d6 %] [% 2d6 +3 fire %] [% 1d20;KH1 %]', diceMalformed)).toHaveLength(1);
  });
});
