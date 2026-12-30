/**
 * @fileoverview Tests the frontmatter blanking.
 *
 * @module tests/unit/src/lib/md/blankFrontmatter.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { blankFrontmatter } from '@/lib/md/blankFrontmatter';
import { describe, expect, it } from 'vitest';

describe('blankFrontmatter', () => {
  it.each(['\n', '\r\n'])('keeps every line break (%j)', (eol) => {
    const source = ['---', 'title: A', '---', '', 'Body'].join(eol);
    expect(blankFrontmatter(source)).toBe(['', '', '', '', 'Body'].join(eol));
  });

  it('leaves a source without frontmatter as it is', () => {
    expect(blankFrontmatter('Body\n\n---\n\nMore')).toBe('Body\n\n---\n\nMore');
  });
});
