/**
 * @fileoverview Tests for the markdown and shortcode reducers.
 *
 * @module tests/unit/src/lib/md/plainText.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-10
 */

import { stripMarkdownSyntax, stripShortcodes } from '@/lib/md/plainText';
import { describe, expect, it } from 'vitest';

describe('stripMarkdownSyntax', () => {
  it.each([
    ['**bold** and *italic*', 'bold and italic'],
    ['__bold__ and _italic_', 'bold and italic'],
    ['_**both**_ and ***both***', 'both and both'],
    ['see [Turns](/rules/turns#major)', 'see Turns'],
    ['![A sword](/sword.webp)', 'A sword'],
    ['#### Charge', 'Charge'],
    ['> quoted', 'quoted'],
    ['- item', 'item'],
  ])('reduces %s', (source, expected) => {
    expect(stripMarkdownSyntax(source)).toBe(expected);
  });
});

describe('stripShortcodes', () => {
  it.each([
    ['a [= 4 stride;ADJ =] radius', 'a 4 stride radius'],
    ['takes [% 3d6 + 5 fire %] damage', 'takes 3d6 + 5 fire damage'],
    ['is [# kw:condition:Prone #]', 'is Prone'],
    ['[# kw:condition:bleeding;the dog bleeds #]', 'the dog bleeds'],
  ])('unwraps %s', (source, expected) => {
    expect(stripShortcodes(source)).toBe(expected);
  });

  it('leaves a malformed keyword as written', () => {
    expect(stripShortcodes('[# kw:bleeding; #]')).toBe('[# kw:bleeding; #]');
  });
});
