/**
 * @fileoverview Tests the rule rejecting shortcode openers with no closer.
 * @module tests/application/rules/tokenUnterminated.test
 */
import { describe, expect, it } from 'vitest';

import { tokenUnterminated } from '../../../src/application/rules/tokenUnterminated.ts';
import { lintBody } from '../../helpers/fixture.ts';

describe('tokenUnterminated', () => {
  it('rejects an opener with no closer on its line', () => {
    const diagnostics = lintBody('Moves [= 2 str…\n\nTakes [% 2d6 fire %] and [# kw:condition:', tokenUnterminated);
    expect(diagnostics.map((diagnostic) => diagnostic.message)).toEqual([expect.stringContaining('"=]"'), expect.stringContaining('"#]"')]);
  });

  it('ignores openers inside code', () => {
    expect(lintBody('Write `[# kw:` to start.\n\n```\n[% 2d6\n```\n', tokenUnterminated)).toEqual([]);
  });
});
