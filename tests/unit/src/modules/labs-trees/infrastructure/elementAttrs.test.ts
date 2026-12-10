/**
 * @fileoverview Unit tests for the MDX element attribute accessors.
 *
 * @module tests/unit/src/modules/labs-trees/infrastructure/elementAttrs.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import {
  childrenNamed,
  choiceAttr,
  countsAttr,
  flagAttr,
  listAttr,
  numberAttr,
  numberListAttr,
  optionalNumberAttr,
  textAttr,
} from '@/modules/labs-trees/infrastructure/elementAttrs';
import type { MdxElement } from '@/modules/labs-trees/infrastructure/mdxElements';

const el = (
  attrs: MdxElement['attrs'],
  children: MdxElement[] = [],
): MdxElement => ({
  name: 'E',
  attrs,
  text: '',
  children,
});

describe('textAttr', () => {
  it('reads a string, falls back when absent and rejects other kinds', () => {
    expect(textAttr(el({ a: 'x' }), 'a')).toBe('x');
    expect(textAttr(el({}), 'a')).toBe('');
    expect(textAttr(el({}), 'a', 'd')).toBe('d');
    expect(() => textAttr(el({ a: 3 }), 'a')).toThrow(
      '<E> needs a as a string',
    );
  });
});

describe('numberAttr and optionalNumberAttr', () => {
  it('reads numbers and rejects other kinds', () => {
    expect(numberAttr(el({ n: 2 }), 'n')).toBe(2);
    expect(() => numberAttr(el({ n: '2' }), 'n')).toThrow('a number');
    expect(optionalNumberAttr(el({}), 'n')).toBeNull();
    expect(optionalNumberAttr(el({ n: 0 }), 'n')).toBe(0);
  });
});

describe('flagAttr', () => {
  it('is true only for a bare attribute', () => {
    expect(flagAttr(el({ f: true }), 'f')).toBe(true);
    expect(flagAttr(el({ f: 'true' }), 'f')).toBe(false);
    expect(flagAttr(el({}), 'f')).toBe(false);
  });
});

describe('list attributes', () => {
  it('splits, trims and drops empty entries', () => {
    expect(listAttr(el({ l: 'a, b ,, c' }), 'l')).toEqual(['a', 'b', 'c']);
    expect(listAttr(el({}), 'l')).toEqual([]);
  });

  it('reads numbers and rejects words', () => {
    expect(numberListAttr(el({ l: '3, 3, 14' }), 'l')).toEqual([3, 3, 14]);
    expect(() => numberListAttr(el({ l: '3, x' }), 'l')).toThrow('numbers');
  });

  it('reads name count pairs in order and rejects malformed pairs', () => {
    expect(countsAttr(el({ c: 'fire 2, two words 1' }), 'c')).toEqual({
      fire: 2,
      'two words': 1,
    });
    expect(Object.keys(countsAttr(el({ c: 'z 1, a 2' }), 'c'))).toEqual([
      'z',
      'a',
    ]);
    expect(() => countsAttr(el({ c: 'fire' }), 'c')).toThrow(
      'name count pairs',
    );
    expect(() => countsAttr(el({ c: 'fire x' }), 'c')).toThrow(
      'name count pairs',
    );
  });
});

describe('choiceAttr', () => {
  it('accepts an allowed value and rejects others', () => {
    expect(choiceAttr(el({ k: 'b' }), 'k', ['a', 'b'] as const)).toBe('b');
    expect(() => choiceAttr(el({ k: 'c' }), 'k', ['a', 'b'] as const)).toThrow(
      'a | b',
    );
  });
});

describe('childrenNamed', () => {
  it('keeps direct children of the name in order', () => {
    const a1 = el({ i: 1 });
    const a2 = el({ i: 2 });
    const other = { ...el({}), name: 'O' };
    expect(childrenNamed(el({}, [a1, other, a2]), 'E')).toEqual([a1, a2]);
  });
});
