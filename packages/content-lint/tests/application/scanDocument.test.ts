/**
 * @fileoverview Tests scanning of tokens, links, headings, prose runs and
 * anchors.
 * @module tests/application/scanDocument.test
 */
import { describe, expect, it } from 'vitest';

import { scanDocument } from '../../src/application/scanDocument.ts';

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

describe('scanDocument', () => {
  const document = scanDocument('en/spells/net.spell.mdx', SOURCE);

  it('reads locale and frontmatter', () => {
    expect(document.locale).toBe('en');
    expect(document.frontmatter.title).toBe('[# kw:ignored #]');
  });

  it('collects tokens outside frontmatter and code, with their region', () => {
    expect(document.tokens.map((token) => `${token.kind}:${token.region}:${token.inner}`)).toEqual([
      'unit:attribute:6 stride',
      'dice:markup:9d9',
      'dice:body:2d6 +1 fire',
      'keyword:body:kw:condition:Blinded;blind',
    ]);
  });

  it('parses each token with its grammar', () => {
    const [unit, , dice, keyword] = document.tokens;
    expect(unit?.kind === 'unit' && unit.parsed?.unit).toBe('stride');
    expect(dice?.kind === 'dice' && dice.parsed?.damageType).toBe('fire');
    expect(keyword?.kind === 'keyword' && keyword.reference).toEqual({ namespace: 'condition', value: 'blinded', display: 'blind' });
  });

  it('collects links with exact URL spans and skips images', () => {
    expect(document.links).toHaveLength(1);
    const [link] = document.links;
    expect(link?.text).toBe('the _rule_');
    expect(SOURCE.slice(link?.urlSpan.start, link?.urlSpan.end)).toBe('/rules/conditions#blinded');
  });

  it('collects headings without emphasis marks, and anchors from headings and title attributes', () => {
    expect(document.headings.map((heading) => `${heading.depth}:${heading.text}:${heading.slug}`)).toEqual(['1:Title Here:title-here']);
    expect(document.anchors).toEqual(['title-here', 'wide-net']);
  });

  it('keeps prose runs free of tokens, links, markup and code', () => {
    const prose = document.prose.map((run) => SOURCE.slice(run.span.start, run.span.end)).join('|');
    expect(prose).toContain('Deals ');
    expect(prose).toContain('Wide Net');
    expect(prose).not.toMatch(/2d6|kw:|rules\/conditions|in-code|import|Title/);
  });

  it('reports an opener with no closer and survives broken frontmatter', () => {
    const broken = scanDocument('en/x.mdx', '---\n: : :\n  - [\n---\n\nA [# kw:open and [= 2 str…\n');
    expect(broken.frontmatter).toEqual({});
    expect(broken.unterminated).toHaveLength(2);
  });
});
