/**
 * @fileoverview Tests the one page compiler.
 *
 * @module tests/unit/src/modules/library/infrastructure/compile/compilePage.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { compilePage } from '@/modules/library/infrastructure/compile/compilePage';
import type { Root } from 'mdast';
import { describe, expect, it } from 'vitest';

/** Registry with one reusable file. */
const REUSABLES = new Map([
  [
    'Shared',
    { name: 'Shared', filePath: 'shared.mdx', body: 'Region.', regions: {} },
  ],
]);

describe('compilePage', () => {
  it('leaves the frontmatter out and keeps the lines', () => {
    let line = 0;
    const reader = () => (tree: Root) => {
      line = tree.children[0].position?.start.line ?? 0;
    };
    const code = compilePage({
      source: '---\ntitle: Secret\n---\n\nBody.',
      locale: 'en',
      readers: [reader],
    });
    expect(line).toBe(5);
    expect(code).toContain('Body.');
    expect(code).not.toContain('Secret');
  });

  it('shows a reader the tag and the page the region', () => {
    let seen = '';
    const reader = () => (tree: Root) => {
      seen = JSON.stringify(tree);
    };
    const code = compilePage({
      source: 'Top.\n\n<Shared />\n',
      locale: 'en',
      reusables: REUSABLES,
      readers: [reader],
    });
    expect(seen).toContain('"Shared"');
    expect(seen).not.toContain('Region.');
    expect(code).toContain('Region.');
    expect(code).not.toContain('Shared');
  });

  it('throws on a source that does not compile', () => {
    expect(() => compilePage({ source: '<Spell>', locale: 'en' })).toThrow();
  });
});
