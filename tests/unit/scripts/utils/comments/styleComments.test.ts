/**
 * @fileoverview Tests the cutting of a stylesheet.
 *
 * @module tests/unit/scripts/utils/comments/styleComments.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

import { describe, expect, it } from 'vitest';
import { cutComments } from '../../../../../scripts/utils/comments/lengthBudget.mjs';

describe('cutting a stylesheet', () => {
  it('cuts a run of adjacent line comments as one comment', () => {
    const source = `// Global stylesheet entry point.
//
// Nothing but an ordered load list.
@use 'reset';
`;
    const result = cutComments(source, 'globals.scss');
    expect(result.count).toBe(1);
    expect(result.text).toBe(`// Global stylesheet entry point.
@use 'reset';
`);
  });

  it('keeps the indent of an indented run', () => {
    const source = `.a {
  // Position variants: one per corner
  top: 0;

  // Entrance animation
  bottom: 0;
}
`;
    expect(cutComments(source, 'a.scss').text).toBe(`.a {
  // Position variants
  top: 0;

  // Entrance animation
  bottom: 0;
}
`);
  });

  it('joins only same-indent neighbours, never across a blank line or code', () => {
    const source = `// One: two
.a {
  color: red;
}
// Three: four
`;
    const result = cutComments(source, 'a.scss');
    expect(result.count).toBe(2);
    expect(result.text).toBe(`// One
.a {
  color: red;
}
// Three
`);
  });

  it('folds a multi-line block comment onto one line', () => {
    const source = `/* A 2r window centered on the cursor. The mask never changes —
   it is centered in this element's own box. */
.aperture {
  inset: 0;
}
`;
    expect(cutComments(source, 'a.scss').text)
      .toBe(`/* A 2r window centered on the cursor. */
.aperture {
  inset: 0;
}
`);
  });

  it('cuts a trailing comment in place', () => {
    const source = '.a {\n  animation: none; /* band parks off-left: static fence */\n}\n';
    expect(cutComments(source, 'a.scss').text).toBe(
      '.a {\n  animation: none; /* band parks off-left */\n}\n',
    );
  });

  it('cuts a doc block at its colon', () => {
    const source = `/**
 * @fileoverview MDX section mixins: stream rail and first-letter decor
 * @module styles/mixins
 */
`;
    expect(cutComments(source, 'a.scss').text).toBe(`/**
 * @fileoverview MDX section mixins
 * @module styles/mixins
 */
`);
  });

  it('leaves commented-out code, banners and strings alone', () => {
    const source = `// --embed-position: absolute;
/* ── Embed Mode ── */
.a {
  // inset: 0;
  background: url('https://x/y.png'); // fine
  content: '// not a comment, kept';
}
`;
    expect(cutComments(source, 'a.scss')).toEqual({
      text: source,
      changed: false,
      count: 0,
    });
  });

  it('does not read // as a comment in plain CSS', () => {
    const source = '.a {\n  color: red; // one, two\n}\n';
    expect(cutComments(source, 'a.css').changed).toBe(false);
  });

  it('is idempotent', () => {
    const source = `/* Skeleton: static ink, no sweep */
// Content area: padding and rhythm
.a {
  color: red;
}
`;
    const once = cutComments(source, 'a.scss').text;
    expect(once).toBe(`/* Skeleton */
// Content area
.a {
  color: red;
}
`);
    expect(cutComments(once, 'a.scss').changed).toBe(false);
  });

  it('leaves a comment a tool reads alone', () => {
    const source = '/* stylelint-disable a, b: c. d */\n.a {\n  top: 0;\n}\n';
    expect(cutComments(source, 'a.scss').changed).toBe(false);
  });
});
