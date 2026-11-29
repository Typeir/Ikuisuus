/**
 * @fileoverview Tests the rule warning about declared keywords with no heading.
 * @module tests/application/rules/frontmatterKeyword.test
 */
import { describe, expect, it } from 'vitest';

import { frontmatterKeyword } from '../../../src/application/rules/frontmatterKeyword.ts';
import { fixture } from '../../helpers/fixture.ts';

describe('frontmatterKeyword', () => {
  it('warns about a declared term no heading bears, at the term', () => {
    const tree = fixture();
    const [diagnostic, ...rest] = tree.lint('en/rules/movement.rule.mdx', frontmatterKeyword);
    expect(rest).toEqual([]);
    expect(tree.get('en/rules/movement.rule.mdx').text.slice(diagnostic?.span.start, diagnostic?.span.end)).toBe('ghost term');
  });
});
