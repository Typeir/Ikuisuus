/**
 * @fileoverview Tests the shortcode checks on raw source.
 *
 * @module tests/unit/scripts/metadata/consistency/shortcodeChecks.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { checkShortcodes } from '@scripts/metadata/consistency/shortcodeChecks';
import { describe, expect, it } from 'vitest';
import { TERMS } from './checkFixture';

/**
 * Near misses of lines.
 *
 * @param {string[]} lines - Lines
 * @returns {string[]} Findings as `line miss pattern`
 */
function misses(...lines: string[]): string[] {
  return checkShortcodes(lines, TERMS).map(
    ({ line, miss, pattern }) => `${line} ${miss} ${pattern}`,
  );
}

describe('checkShortcodes', () => {
  it('accepts each correct shortcode', () => {
    expect(
      misses(
        '[% 2d20;KH1 + 5 fire %] [= 1/5 stride;ADJ =] [# kw:condition:Prone;falls #]',
        '[# kw:difficult terrain #] [# kw:recovery #]',
      ),
    ).toEqual([]);
  });

  it('finds an opener before another shortcode', () => {
    expect(misses('Take [% 2d6 fire and move [= 2 stride =].')).toEqual([
      '1 unclosed [% {dice} {modifier} {damage type} %]',
    ]);
  });

  it('finds a closer without its opener', () => {
    expect(misses('Move 2 stride =].')).toEqual([
      '1 unclosed [= {number} {stride|league|burden|volume} =]',
    ]);
  });

  it('names the nearest keyword and damage type', () => {
    expect(misses('[# kw:reist #]', '[% 1d6 pyschic %]')).toEqual([
      '1 keyword [# kw:resist #]',
      '2 damage-type [% 1d6 psychic %]',
    ]);
    expect(misses('[# kw:briefy #]', '[% 1d6 psychc %]')).toEqual([
      '1 keyword [# kw:briefly #]',
      '2 damage-type [% 1d6 psychic %]',
    ]);
  });

  it('leaves code blocks alone', () => {
    expect(misses('```', '[% 2d6', '```')).toEqual([]);
  });
});
