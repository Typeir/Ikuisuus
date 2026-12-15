/**
 * @fileoverview Pins the package grammar to the application's copies, and tests it against the real content tree.
 * @module tests/grammar/parity.test
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { loadConfig } from '../../src/adapters/config.ts';
import { openWorkspace } from '../../src/adapters/workspace.ts';
import { keywordsOf } from '../../src/application/buildRegistry.ts';
import { extractProducedKeys } from '../../src/grammar/producedKeys.ts';

/** Repository root, two folders above the package. */
const REPOSITORY = resolve(import.meta.dirname, '..', '..', '..', '..');

/** Package grammar file mapped to the application file it was copied from. */
const COPIES: Readonly<Record<string, string>> = {
  'keywordExpression.ts': 'src/lib/md/keywordExpressionParser.ts',
  'diceExpression.ts': 'src/lib/md/diceExpressionParser.ts',
  'unitExpression.ts': 'src/lib/md/unitExpressionParser.ts',
  'anchorSlug.ts': 'src/modules/library/domain/anchorSlug.ts',
  'keywordIndex.ts': 'src/lib/md/keywordIndex.ts',
  'producedKeys.ts': 'src/lib/md/keywordIndexRegistry.ts',
  'libraryUrl.ts': 'src/lib/md/libraryUrl.ts',
  'spellDocument.ts': 'src/lib/md/spellDocument.ts',
};

/**
 * Reduces a source file to its code, without imports, comments and blank lines.
 *
 * @param {string} path - Absolute file path
 * @returns {string} Code lines joined by newlines
 */
function codeOf(path: string): string {
  return readFileSync(path, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== '' && !line.startsWith('import ') && !/^\} from '/.test(line) && !/^[A-Za-z_]+,$/.test(line))
    .join('\n');
}

describe('grammar parity', () => {
  const present = existsSync(join(REPOSITORY, 'src', 'lib', 'md'));

  it.runIf(present).each(Object.entries(COPIES))('%s matches %s', (copy, original) => {
    expect(codeOf(join(REPOSITORY, 'packages', 'content-lint', 'src', 'grammar', copy))).toBe(codeOf(join(REPOSITORY, original)));
  });
});

describe('real content tree', () => {
  const present = existsSync(join(REPOSITORY, 'src', 'content', 'en')) && existsSync(join(REPOSITORY, 'content-lint.config.json'));

  it.runIf(present)('produces the same keyword keys as the application extractor for every file', () => {
    const workspace = openWorkspace(loadConfig(REPOSITORY));
    const differing = workspace.documents().filter((document) => JSON.stringify(keywordsOf(document).map((entry) => entry.key).sort()) !== JSON.stringify(extractProducedKeys(document.text)));
    expect(differing.map((document) => document.path)).toEqual([]);
  });

  it.runIf(present)('scans every file without an unreadable token position', () => {
    const workspace = openWorkspace(loadConfig(REPOSITORY));
    for (const document of workspace.documents()) {
      for (const token of document.tokens) expect(document.text.slice(token.span.start, token.span.start + 2)).toMatch(/^\[[#%=]$/);
    }
  });
});
