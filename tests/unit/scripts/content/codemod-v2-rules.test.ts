/**
 * @fileoverview Tests for the Damocles 2.0 rules codemod.
 * @description The modifier table sits on the 0-based scale, and exact edits apply only at their ruled count.
 *
 * @module tests/unit/scripts/content/codemod-v2-rules.test
 * @version 0.1.0
 * @author Typeir
 * @since 2026-12-01
 */

import { describe, expect, it } from 'vitest';
import {
  EDITS,
  STAT_PROFICIENCY,
  countOf,
  modifierTable,
  run,
} from '../../../../scripts/content/codemod-v2-rules.mjs';

const MDX = 'src/content/en/probe.mdx';

/**
 * Builds a reader over in-memory files.
 *
 * @param {Record<string, string>} files - Text by path.
 * @returns {(path: string) => string} Reader.
 */
function reader(files: Record<string, string>): (path: string) => string {
  return (path) => {
    if (!(path in files)) {
      throw new Error(`unexpected read: ${path}`);
    }
    return files[path];
  };
}

describe('modifierTable', () => {
  const lines = modifierTable().split('\n');

  it('starts with the header and alignment rows', () => {
    expect(lines.slice(0, 2)).toEqual(['|   Score | Modifier |', '| ------: | :------: |']);
  });

  it.each([
    ['|  −10–−9 |    −5    |'],
    ['|     0–1 |    +0    |'],
    ['|   18–19 |    +9    |'],
    ['|      20 |   +10    |'],
  ])('contains %s', (row) => {
    expect(lines).toContain(row);
  });

  it('writes negatives with U+2212 and runs score −10 to 20', () => {
    expect(lines.slice(2).join('\n')).not.toContain('-');
    expect(lines).toHaveLength(2 + 16);
    expect(lines[2]).toContain('−10–−9');
    expect(lines.at(-1)).toContain('20');
  });
});

describe('STAT_PROFICIENCY', () => {
  it('opens with the section heading and ends with a separator', () => {
    expect(STAT_PROFICIENCY[0]).toBe('### Stat Proficiency');
    expect(STAT_PROFICIENCY.slice(-2)).toEqual(['---', '']);
  });
});

describe('EDITS', () => {
  it('gives every edit a ruling and a positive count', () => {
    for (const edit of EDITS) {
      expect(edit.ruling.length).toBeGreaterThan(0);
      expect(edit.count).toBeGreaterThan(0);
      expect(edit.from).not.toBe(edit.to);
    }
  });
});

describe('countOf', () => {
  it.each([
    ['a b a b a', 'a', 3],
    ['aaaa', 'aa', 2],
    ['abc', 'x', 0],
    ['line\nline\n', 'line\n', 2],
  ])('counts %j in %j', (text, needle, count) => {
    expect(countOf(text, needle)).toBe(count);
  });
});

describe('run', () => {
  it('applies an edit at its count and records the ruling', () => {
    const edits = [{ path: MDX, ruling: 'probe ruling', from: 'Topple', to: 'Fell', count: 2 }];
    const result = run(edits, reader({ [MDX]: 'Topple and Topple.\n' }));
    expect(result.edits).toEqual([{ path: MDX, before: 'Topple and Topple.\n', after: 'Fell and Fell.\n' }]);
    expect(result.applied).toEqual([{ path: MDX, ruling: 'probe ruling' }]);
  });

  it('throws when the count is wrong', () => {
    const edits = [{ path: MDX, ruling: 'probe', from: 'Topple', to: 'Fell', count: 1 }];
    expect(() => run(edits, reader({ [MDX]: 'Topple and Topple.\n' }))).toThrow(/expected 1 .* found 2/);
    expect(() => run(edits, reader({ [MDX]: 'Nothing.\n' }))).toThrow(/found 0/);
  });

  it('matches multi-line edits in CRLF files and keeps CRLF', () => {
    const edits = [{ path: MDX, ruling: 'probe', from: 'one\ntwo', to: 'one\nhalf\ntwo', count: 1 }];
    const result = run(edits, reader({ [MDX]: 'one\r\ntwo\r\n' }));
    expect(result.edits[0].after).toBe('one\r\nhalf\r\ntwo\r\n');
  });

  it('keeps LF files on LF', () => {
    const edits = [{ path: MDX, ruling: 'probe', from: 'one\ntwo', to: 'one\nhalf\ntwo', count: 1 }];
    expect(run(edits, reader({ [MDX]: 'one\ntwo\n' })).edits[0].after).toBe('one\nhalf\ntwo\n');
  });

  it('replaces only the first match when `first` is set', () => {
    const edits = [{ path: MDX, ruling: 'probe', from: '### Strength\n', to: '### Ranks\n### Strength\n', count: 1, first: true }];
    const result = run(edits, reader({ [MDX]: '### Strength\nA\n### Strength\nB\n' }));
    expect(result.edits[0].after).toBe('### Ranks\n### Strength\nA\n### Strength\nB\n');
  });

  it('throws when a `first` edit finds nothing', () => {
    const edits = [{ path: MDX, ruling: 'probe', from: 'absent', to: 'x', count: 1, first: true }];
    expect(() => run(edits, reader({ [MDX]: 'text\n' }))).toThrow(/found 0/);
  });

  it('inserts `to` literally without replacement patterns', () => {
    const edits = [{ path: MDX, ruling: 'probe', from: 'x', to: '$&$1', count: 1, first: true }];
    expect(run(edits, reader({ [MDX]: 'x\n' })).edits[0].after).toBe('$&$1\n');
  });

  it('reads each file once and chains edits on the same file', () => {
    const reads: string[] = [];
    const edits = [
      { path: MDX, ruling: 'first', from: 'a', to: 'b', count: 1 },
      { path: MDX, ruling: 'second', from: 'b', to: 'c', count: 1 },
    ];
    const result = run(edits, (path: string) => {
      reads.push(path);
      return 'a\n';
    });
    expect(reads).toEqual([MDX]);
    expect(result.edits).toEqual([{ path: MDX, before: 'a\n', after: 'c\n' }]);
    expect(result.applied.map((item) => item.ruling)).toEqual(['first', 'second']);
  });
});
