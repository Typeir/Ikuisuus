/**
 * @fileoverview Tests where the first sentence of a comment ends.
 *
 * @module tests/unit/scripts/utils/comments/sentences.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

import { describe, expect, it } from 'vitest';
import { firstSentence, firstSentenceEnd } from '../../../../../scripts/utils/comments/sentences.mjs';

describe('firstSentenceEnd', () => {
  it('cuts at the first terminator followed by whitespace or end', () => {
    expect(firstSentence('Foo bar. Baz qux.')).toBe('Foo bar.');
    expect(firstSentence('Foo bar?\nBaz.')).toBe('Foo bar?');
    expect(firstSentence('Foo bar!')).toBe('Foo bar!');
    expect(firstSentenceEnd('No terminator here')).toBe(-1);
  });

  it('ignores dots inside words, numbers and versions', () => {
    expect(firstSentence('Reads window.ik.ws at 1.5 seconds. Then more.')).toBe(
      'Reads window.ik.ws at 1.5 seconds.',
    );
    expect(firstSentence('Next.js 15 app. More.')).toBe('Next.js 15 app.');
  });

  it('skips backtick spans, fenced code and brace groups', () => {
    expect(firstSentence('Reads `a. b` then stops. More.')).toBe('Reads `a. b` then stops.');
    expect(firstSentence('See {@link Foo.bar} first. More.')).toBe('See {@link Foo.bar} first.');
    expect(firstSentence('```\nfoo. bar\n```\nDone. More.')).toBe('```\nfoo. bar\n```\nDone.');
    expect(firstSentence('{Record<string, { a: number }>} A map. More.')).toBe(
      '{Record<string, { a: number }>} A map.',
    );
    expect(firstSentenceEnd('Unclosed `span. More.')).toBe(-1);
  });

  it('keeps list markers, abbreviations and ellipses', () => {
    expect(firstSentenceEnd('Priority\n1. Minor Action\n2. action\n- bullet')).toBe(-1);
    expect(firstSentence('Uses e.g. foo. Then bar.')).toBe('Uses e.g. foo.');
    expect(firstSentence('Loads foo... then bar. More.')).toBe('Loads foo...');
  });

  it('includes a closing quote or paren after the terminator', () => {
    expect(firstSentence('Prints "Done." Then more.')).toBe('Prints "Done."');
    expect(firstSentence('Clamps (to [0, 1].) Then more.')).toBe('Clamps (to [0, 1].)');
  });
});

describe('the colon break', () => {
  it('ends a sentence like a terminator, and is dropped with it', () => {
    expect(firstSentence('The block is a hover, not text: a reader sees only its display text.')).toBe(
      'The block is a hover, not text',
    );
    expect(firstSentence('Moving window: a 2r square')).toBe('Moving window');
  });

  it('loses to an earlier terminator', () => {
    expect(firstSentence('Foo bar. Baz: qux.')).toBe('Foo bar.');
  });

  it('needs whitespace after it, so pseudo-selectors and times survive', () => {
    expect(firstSentence('Nine-slice base for a ::before')).toBe('Nine-slice base for a ::before');
    expect(firstSentence('Runs at 10:30 sharp')).toBe('Runs at 10:30 sharp');
  });

  it('ignores a colon inside a code span or a type', () => {
    expect(firstSentence('Reads `kw: condition` first. More.')).toBe('Reads `kw: condition` first.');
    expect(firstSentence('{Record<string, { a: number }>} A map: of things.')).toBe(
      '{Record<string, { a: number }>} A map',
    );
  });
});

describe('the word budget', () => {
  const LONG =
    'Cleans text for atomic plaintext fields and every other field, stripping markdown, link syntax and authoring macros.';

  it('cuts at the next comma once the sentence runs past the budget', () => {
    expect(firstSentence(LONG, { words: 8 })).toBe('Cleans text for atomic plaintext fields and every other field');
    expect(firstSentence(LONG, { words: 12 })).toBe(
      'Cleans text for atomic plaintext fields and every other field, stripping markdown',
    );
  });

  it('leaves a sentence inside the budget alone', () => {
    expect(firstSentence('Short, terse and done.', { words: 12 })).toBe('Short, terse and done.');
  });

  it('does nothing when no comma follows the budget', () => {
    const clause = 'One two three four five six seven eight nine ten eleven twelve thirteen.';
    expect(firstSentence(clause, { words: 5 })).toBe(clause);
  });

  it('counts words across the line breaks a wrapped comment adds', () => {
    expect(firstSentence('one two three\nfour five six,\nseven eight', { words: 5 })).toBe(
      'one two three\nfour five six',
    );
  });

  it('is on by default', () => {
    expect(firstSentence('Container positions, one per corner')).toBe(
      'Container positions, one per corner',
    );
    expect(firstSentence(LONG)).toBe(
      'Cleans text for atomic plaintext fields and every other field, stripping markdown',
    );
  });
});

describe('breaks the nuker does not take', () => {
  it('leaves a comma inside brackets or braces alone', () => {
    expect(firstSentence('Clamped to [1/120, 1] on write', { words: 3 })).toBe(
      'Clamped to [1/120, 1] on write',
    );
    expect(firstSentence('A {Record<string, number>} of counts', { words: 2 })).toBe(
      'A {Record<string, number>} of counts',
    );
  });

  it('leaves a comma inside the budget and a bare semicolon alone', () => {
    expect(firstSentence('Container positions, one per corner')).toBe(
      'Container positions, one per corner',
    );
    expect(firstSentence('Entrance animation; runs once')).toBe('Entrance animation; runs once');
  });

  it('leaves text without any break alone', () => {
    expect(firstSentence('Responsive adjustments')).toBe('Responsive adjustments');
  });
});
