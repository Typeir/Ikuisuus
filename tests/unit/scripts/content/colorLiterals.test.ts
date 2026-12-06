/**
 * @fileoverview Tests for the color literal finders.
 *
 * @module tests/unit/scripts/content/colorLiterals.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

import { describe, expect, it } from 'vitest';
import {
  findInStylesheet,
  findInTsx,
} from '../../../../.github/scripts/colorLiterals';

/**
 * Wraps a declaration in a rule and lists the literals in it.
 *
 * @param {string} declaration - CSS declaration without the semicolon
 * @returns {string[]} Literals as written
 */
function css(declaration: string): string[] {
  return findInStylesheet(`.a {\n  ${declaration};\n}\n`).map(
    ({ text }) => text,
  );
}

/**
 * Lists the literals in a TSX expression.
 *
 * @param {string} code - TSX source
 * @returns {string[]} Literals as written
 */
function tsx(code: string): string[] {
  return findInTsx(code).map(({ text }) => text);
}

describe('findInStylesheet', () => {
  it.each([
    ['color: #fff', '#fff'],
    ['color: #FF00AA80', '#FF00AA80'],
    ['color: rgb(255, 0, 0)', 'rgb(255, 0, 0)'],
    ['background: rgba(0 0 0 / 50%)', 'rgba(0 0 0 / 50%)'],
    ['color: hsl(0 100% 50%)', 'hsl(0 100% 50%)'],
    ['color: oklch(60% 0.1 20)', 'oklch(60% 0.1 20)'],
    ['color: color(display-p3 1 0 0)', 'color(display-p3 1 0 0)'],
    ['background: Red', 'Red'],
    ['background: transparent', 'transparent'],
    ['--local: white', 'white'],
    ['$local: #123456', '#123456'],
    ['color: var(--x, #abc)', '#abc'],
    ['color: rgba(#000, $alpha)', '#000'],
    ['border: 1px solid black', 'black'],
    ['@include glow(#abcdef)', '#abcdef'],
  ])('flags %s', (declaration, literal) => {
    expect(css(declaration)).toEqual([literal]);
  });

  it('flags a literal color whose alpha alone is a variable', () => {
    expect(css('color: rgb(0 0 0 / var(--alpha))')).toHaveLength(1);
  });

  it.each([
    'color: var(--color-red)',
    'color: var(--white)',
    'color: rgb(var(--color-shadow))',
    'color: rgb(var(--color-shadow) / 0.5)',
    'color: rgb(from var(--color-bg) r g b / 0.5)',
    'color: hsl(var(--hue) 50% 40%)',
    'color: rgba($color, 0.5)',
    'color: currentColor',
    'color: #{$name}',
    "content: 'red #fff'",
    'background: url(red.svg#abc)',
    'width: calc(1px * tan(30deg))',
    'animation: snow 1s',
    'font-family: Tan, serif',
  ])('allows %s', (declaration) => {
    expect(css(declaration)).toEqual([]);
  });

  it('reads values only, not selectors, names or comments', () => {
    const sheet = [
      '// #fff red',
      '/* rgb(0, 0, 0) */',
      '#add .red, a:not(.tan):hover { $white: 1px; }',
      '@use "red";',
      '.a { &-black { color: var(--x); } }',
    ].join('\n');
    expect(findInStylesheet(sheet)).toEqual([]);
  });

  it('reports the line of each literal in a value that spans lines', () => {
    const sheet =
      '.a {\n  background: linear-gradient(\n    #000,\n    white\n  );\n}\n.b { color: #111 }';
    expect(findInStylesheet(sheet)).toEqual([
      { line: 3, text: '#000' },
      { line: 4, text: 'white' },
      { line: 7, text: '#111' },
    ]);
  });
});

describe('findInTsx', () => {
  it('flags hex and color functions in any string', () => {
    expect(tsx("const a = '#ff0000';")).toEqual(['#ff0000']);
    expect(tsx('const a = `1px solid ${b} rgba(0,0,0,0.5)`;')).toEqual([
      'rgba(0,0,0,0.5)',
    ]);
    expect(tsx('<i className="text-[#123456]" />')).toEqual(['#123456']);
  });

  it('flags names where a color is expected', () => {
    expect(tsx("<i style={{ color: on ? 'red' : 'white' }} />")).toEqual([
      'red',
      'white',
    ]);
    expect(tsx("const s = { backgroundColor: 'black' };")).toEqual(['black']);
    expect(tsx("const s = { border: '1px solid tan' };")).toEqual(['tan']);
    expect(tsx('<path fill="green" stroke="none" />')).toEqual(['green']);
  });

  it('leaves other words, anchors, tokens and comments alone', () => {
    expect(tsx("const label = 'red'; const b = { name: 'violet' };")).toEqual(
      [],
    );
    expect(tsx('<a href="#section-2">#1234 red</a>')).toEqual([]);
    expect(tsx("<i style={{ color: 'var(--color-red)' }} />")).toEqual([]);
    expect(tsx('/** #fff */\nconst a = 1; // rgb(0, 0, 0)')).toEqual([]);
  });

  it('reports the line', () => {
    expect(findInTsx("const a = 1;\nconst b = '#abc';")).toEqual([
      { line: 2, text: '#abc' },
    ]);
  });
});
