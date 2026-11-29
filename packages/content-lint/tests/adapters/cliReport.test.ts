/**
 * @fileoverview Tests terminal formatting and summaries.
 * @module tests/adapters/cliReport.test
 */
import { describe, expect, it } from 'vitest';

import { atLeast, formatFile, formatSummary } from '../../src/adapters/cliReport.ts';

describe('cliReport', () => {
  const report = { path: 'a.mdx', text: 'one\ntwo [# x #]', diagnostics: [{ ruleId: 'keyword/malformed', severity: 'error' as const, message: 'Bad.', span: { start: 8, end: 15 } }] };

  it('compares severities against a threshold', () => {
    expect(atLeast('error', 'warning')).toBe(true);
    expect(atLeast('hint', 'warning')).toBe(false);
  });

  it('formats one-based line and column', () => {
    expect(formatFile(report)).toEqual(['a.mdx:2:5 error keyword/malformed Bad.']);
  });

  it('summarises per rule and per severity', () => {
    expect(formatSummary([report])).toEqual(['     1 error keyword/malformed', '1 files: 1 error, 0 warning, 0 information, 0 hint']);
  });
});
