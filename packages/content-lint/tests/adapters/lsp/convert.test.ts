/**
 * @fileoverview Tests the protocol converters.
 * @module tests/adapters/lsp/convert.test
 */
import { describe, expect, it } from 'vitest';
import { DiagnosticSeverity } from 'vscode-languageserver/node';

import { toCompletionItem, toLspDiagnostic, toRange } from '../../../src/adapters/lsp/convert.ts';
import { lineStarts } from '../../../src/application/positions.ts';

describe('convert', () => {
  const starts = lineStarts('ab\ncd');

  it('converts spans, findings and proposals', () => {
    expect(toRange(starts, { start: 3, end: 5 })).toEqual({ start: { line: 1, character: 0 }, end: { line: 1, character: 2 } });
    expect(toLspDiagnostic(starts, { ruleId: 'x/y', severity: 'hint', message: 'M.', span: { start: 0, end: 1 } })).toMatchObject({ severity: DiagnosticSeverity.Hint, code: 'x/y', source: 'content-lint' });
    expect(toCompletionItem(starts, { label: 'fire', detail: 'd', insertText: 'fire', replace: { start: 0, end: 2 }, kind: 'damage-type' }).textEdit).toMatchObject({ newText: 'fire' });
  });
});
