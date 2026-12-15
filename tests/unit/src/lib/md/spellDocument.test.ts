/**
 * @fileoverview Spell Document Reader Unit Tests
 * @description Tests the element tree read off a spell file, its ranges and its unclosed tags.
 *
 * @module tests/unit/src/lib/md/spellDocument.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-14
 *
 * @requires vitest Testing framework
 */

import { describe, expect, it } from 'vitest';

import {
  findElements,
  ownSpans,
  readElements,
  spellLevelOf,
} from '@/lib/md/spellDocument';

const SPELL = [
  '# Probe',
  '',
  '<Spell',
  '  level="4"',
  '  ritual',
  '  targets="creatures in a [= 4 stride;ADJ =] cube > the rest">',
  '',
  'Targets save CON.',
  '',
  '<Feature targets="one creature">',
  '',
  '#### The Beam',
  '',
  'Prose.',
  '',
  '</Feature>',
  '',
  '<Overcast per="+1">the spell gains [% 1d8 %] damage.</Overcast>',
  '',
  '</Spell>',
  '',
  '<SpellLists members={["wizard", "tinker"]} />',
  '',
].join('\n');

describe('readElements', () => {
  it('should read the outermost elements in file order', () => {
    expect(readElements(SPELL).map((element) => element.name)).toEqual([
      'Spell',
      'SpellLists',
    ]);
  });

  it('should read quoted, braced and bare attributes', () => {
    const [spell, lists] = readElements(SPELL);
    expect(spell?.attributes).toEqual({
      level: '4',
      ritual: true,
      targets: 'creatures in a [= 4 stride;ADJ =] cube > the rest',
    });
    expect(lists?.attributes.members).toBe('["wizard", "tinker"]');
  });

  it('should nest the elements a body holds', () => {
    const [spell] = readElements(SPELL);
    expect(spell?.children.map((element) => element.name)).toEqual([
      'Feature',
      'Overcast',
    ]);
  });

  it('should give the range and the body of an element', () => {
    const [overcast] = findElements(readElements(SPELL), 'Overcast');
    expect(SPELL.slice(overcast?.span.start, overcast?.span.end)).toBe(
      '<Overcast per="+1">the spell gains [% 1d8 %] damage.</Overcast>',
    );
    expect(SPELL.slice(overcast?.tagSpan.start, overcast?.tagSpan.end)).toBe(
      '<Overcast per="+1">',
    );
    expect(overcast?.body).toBe('the spell gains [% 1d8 %] damage.');
    expect(overcast?.inline).toBe(true);
  });

  it('should tell a block element from an inline one', () => {
    const [feature] = findElements(readElements(SPELL), 'Feature');
    expect(feature?.inline).toBe(false);
    expect(feature?.closed).toBe(true);
  });

  it('should treat a self-closing tag as a closed empty element', () => {
    const [, lists] = readElements(SPELL);
    expect(lists).toMatchObject({ closed: true, inline: true, body: '' });
  });

  it('should mark an element with no closing tag as unclosed', () => {
    const [overcast] = readElements('<Overcast per="+1">\n\nmore.\n');
    expect(overcast).toMatchObject({ closed: false, body: '' });
    expect(overcast?.span).toEqual(overcast?.tagSpan);
  });

  it('should hand the children of an unclosed element to the element around it', () => {
    const [spell] = readElements(
      '<Spell>\n<Overcast>\n<Feature>\n</Feature>\n</Spell>',
    );
    expect(spell?.children.map((element) => element.name)).toEqual([
      'Overcast',
      'Feature',
    ]);
    expect(spell?.children[0]?.closed).toBe(false);
    expect(spell?.children[1]?.closed).toBe(true);
  });

  it('should ignore a closing tag that closes nothing', () => {
    expect(readElements('</Overcast>\n<Choice></Choice>')).toHaveLength(1);
  });

  it('should ignore lowercase tags and malformed openings', () => {
    expect(readElements('<span>5th+</span> a < b <Broken attr=>')).toEqual([]);
  });

  it('should read no element off a text without one', () => {
    expect(readElements('Plain prose.')).toEqual([]);
  });
});

describe('findElements', () => {
  it('should find an element at any depth', () => {
    const nested =
      '<Spell><Overcast at="5th+"><Feature></Feature></Overcast></Spell>';
    expect(findElements(readElements(nested), 'Feature')).toHaveLength(1);
  });

  it('should return matches in file order', () => {
    const text =
      '<Overcast per="+1">a</Overcast>\n<Overcast per="+2">b</Overcast>';
    expect(
      findElements(readElements(text), 'Overcast').map(
        (element) => element.body,
      ),
    ).toEqual(['a', 'b']);
  });
});

describe('ownSpans', () => {
  it('should list the body text no child element covers', () => {
    const [spell] = readElements(SPELL);
    const own = spell
      ? ownSpans(spell).map((span) => SPELL.slice(span.start, span.end).trim())
      : [];
    expect(own).toEqual(['Targets save CON.', '', '']);
  });

  it('should return the whole body of an element without children', () => {
    const [overcast] = findElements(readElements(SPELL), 'Overcast');
    expect(overcast ? ownSpans(overcast) : []).toEqual([
      {
        start: overcast?.bodyStart,
        end: (overcast?.bodyStart ?? 0) + (overcast?.body.length ?? 0),
      },
    ]);
  });
});

describe('spellLevelOf', () => {
  it.each([
    ['<Spell level="4">', 4],
    ['<Spell level="cantrip">', 0],
    ['<Spell level="Cantrip">', 0],
    ['<Spell level="high">', null],
    ['<Spell level="">', null],
    ['<Spell ritual>', null],
  ])('should read %s as %s', (tag, level) => {
    expect(spellLevelOf(readElements(`${tag}</Spell>`)[0])).toBe(level);
  });

  it('should read no level without an element', () => {
    expect(spellLevelOf(undefined)).toBeNull();
  });
});
