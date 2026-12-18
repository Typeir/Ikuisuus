/**
 * @fileoverview Unit tests for the MDX element reader.
 *
 * @module tests/unit/src/modules/labs-trees/infrastructure/mdxElements.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import {
  findElements,
  parseMdxElements,
} from '@/modules/labs-trees/infrastructure/mdxElements';

describe('parseMdxElements', () => {
  it('reads literal, expression and bare attributes', () => {
    const [el] = parseMdxElements(
      '<A s="x" n={3} f={-1.5} b={true} z={null} flag />',
    );
    expect(el).toEqual({
      name: 'A',
      attrs: { s: 'x', n: 3, f: -1.5, b: true, z: null, flag: true },
      text: '',
      children: [],
    });
  });

  it('skips front matter and reads nested elements through paragraphs', () => {
    const source = [
      '---',
      'title: "T: x"',
      '---',
      '',
      '# Heading',
      '',
      '<Outer k="v">',
      '  Own `code` text and *stress*.',
      '  <Inner>inner words</Inner>',
      '</Outer>',
    ].join('\n');
    const [outer] = parseMdxElements(source);
    expect(outer.name).toBe('Outer');
    expect(outer.text).toBe('Own code text and stress.');
    expect(outer.children).toEqual([
      { name: 'Inner', attrs: {}, text: 'inner words', children: [] },
    ]);
  });

  it('skips spread attributes and the text of inline expressions', () => {
    const [el] = parseMdxElements('<A {...rest} k="v">one{" gap "}two</A>');
    expect(el).toEqual({
      name: 'A',
      attrs: { k: 'v' },
      text: 'onetwo',
      children: [],
    });
  });

  it('names a fragment with an empty string', () => {
    expect(parseMdxElements('<>x</>')[0].name).toBe('');
  });

  it('reads the braces of a formula as math', () => {
    const source = '$$\nU_{\\text{turn}} = 1\n$$\n\n<A x="1" />';
    expect(parseMdxElements(source).map((e) => e.name)).toEqual(['A']);
  });
});

describe('findElements', () => {
  it('finds elements of a name at any depth in document order', () => {
    const tree = parseMdxElements(
      '<A><B id="1" /><C><B id="2" /></C></A>\n\n<B id="3" />',
    );
    expect(findElements(tree, 'B').map((b) => b.attrs.id)).toEqual([
      '1',
      '2',
      '3',
    ]);
  });
});
