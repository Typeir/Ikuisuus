/**
 * @fileoverview Tests the block writer.
 *
 * @module tests/unit/scripts/metadata/golden/flow.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { sourceLines } from '@scripts/metadata/golden/views';
import { describe, expect, it } from 'vitest';
import { golden } from './goldenFixture';

describe('writeFlow', () => {
  it.each([
    ['a list', '- one\n- **two.** more\n  and more\n'],
    ['a numbered list', '1. one\n2. two\n'],
    ['a table', '| A | B |\n| --- | --- |\n| 1 | [% 1d6 %] |\n'],
    ['a quote', '> one\n> two\n'],
    ['a rule', 'one\n\n---\n\ntwo\n'],
  ])('keeps the lines of %s', (_, source) => {
    const page = `# Page\n\n${source}`;
    expect(sourceLines(golden(page).blocks)).toEqual(page.trimEnd().split('\n'));
  });
});
