/**
 * @fileoverview Tests region painting and attribute collection.
 * @module tests/application/regions.test
 */
import { describe, expect, it } from 'vitest';

import { frontmatterEnd, mapRegions } from '../../src/application/regions.ts';

/** File exercising every region. */
const SOURCE = [
  '---',
  'title: "[# kw:ignored #]"',
  '---',
  '',
  'import X from "./x"',
  '',
  '# Title *Here*',
  '',
  '<Spell title="Wide Net" range="[= 6 stride =]" list={["a-b", "[% 9d9 %]"]}>',
  '',
  'Deals [% 2d6 +1 fire %] to a [# kw:condition:Blinded;blind #] target, see [the _rule_](/rules/conditions#blinded "tip").',
  '',
  '```',
  '[# kw:in-code #]',
  '```',
  '',
  '![art](/library/images/x.webp) and `[= 1 stride =]` inline.',
  '',
  '</Spell>',
].join('\n');

describe('mapRegions', () => {
  it('finds the end of frontmatter, and none when the file has no fence', () => {
    expect(SOURCE.slice(0, frontmatterEnd(SOURCE))).toBe('---\ntitle: "[# kw:ignored #]"\n---\n');
    expect(frontmatterEnd('# Title\n')).toBe(0);
  });

  it('paints frontmatter, headings, markup, attributes, code and body', () => {
    const regions = mapRegions(SOURCE);
    const at = (needle: string): string => regions.at(SOURCE.indexOf(needle));
    expect(at('title:')).toBe('frontmatter');
    expect(at('import X')).toBe('markup');
    expect(at('# Title')).toBe('heading');
    expect(at('<Spell')).toBe('markup');
    expect(at('Wide Net')).toBe('attribute');
    expect(at('"a-b"')).toBe('markup');
    expect(at('Deals')).toBe('body');
    expect(at('[# kw:in-code')).toBe('code');
    expect(at('`[= 1 stride')).toBe('code');
  });

  it('collects quoted attribute values with their names', () => {
    expect(mapRegions(SOURCE).attributes.map((attribute) => `${attribute.name}=${attribute.value}`)).toEqual(['title=Wide Net', 'range=[= 6 stride =]']);
  });

  it('leaves a lone angle bracket in prose as body', () => {
    expect(mapRegions('a < b and x <5 here').at(2)).toBe('body');
  });
});
