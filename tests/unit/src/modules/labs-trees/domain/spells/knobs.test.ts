/**
 * @fileoverview spell knob tests
 * @description Compares knob and filter transitions with the artifact inputs.
 *
 * @module tests/unit/src/modules/labs-trees/domain/spells/knobs
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { describe, expect, it } from 'vitest';

import { readFixture } from '@tests/fixtures/labs-trees/harness';
import {
  parseSegmentValue,
  setBase,
  setKnob,
  setList,
  setPlace,
  setQuery,
  setRole,
  setShow,
  setSide,
  setSort,
  toggleTag,
} from '@/modules/labs-trees/domain/spells/knobs';
import type { NumericKnob } from '@/modules/labs-trees/domain/spells/knobs';
import { DEFAULT_KNOBS } from '@/modules/labs-trees/domain/spells/model';

const table = readFixture<{
  knobs: { key: NumericKnob | 'base'; input: string; value: number }[];
  sideFalse: boolean;
  sideTrue: boolean;
  filters: Record<string, { st?: Record<string, unknown> }>;
}>('spells-table.golden.json');

describe('setKnob and setBase', () => {
  it('match every artifact input, unclamped except base', () => {
    for (const k of table.knobs) {
      const st =
        k.key === 'base'
          ? setBase(DEFAULT_KNOBS, k.input)
          : setKnob(DEFAULT_KNOBS, k.key, k.input);
      expect(st[k.key], `${k.key}=${k.input}`).toBe(k.value);
    }
  });
});

describe('segment setters', () => {
  it('parse segment values and set side, place and show', () => {
    expect(parseSegmentValue('true')).toBe(true);
    expect(parseSegmentValue('false')).toBe(false);
    expect(parseSegmentValue('drop')).toBe('drop');
    expect(setSide(DEFAULT_KNOBS, false).side).toBe(table.sideFalse);
    expect(setSide(DEFAULT_KNOBS, true).side).toBe(table.sideTrue);
    expect(setPlace(DEFAULT_KNOBS, 'drop').place).toBe('drop');
    expect(setShow(DEFAULT_KNOBS, 'moved').show).toBe('moved');
  });
});

describe('toggleTag', () => {
  it('sets a tag, then clears it on the second click', () => {
    const on = toggleTag(DEFAULT_KNOBS, 'slot-wording');
    expect(on).toEqual(table.filters['tag=slot-wording'].st);
    expect(toggleTag(on, 'slot-wording')).toEqual(
      table.filters['tag=cleared'].st,
    );
  });
});

describe('select setters', () => {
  it('build the combined filter state of the artifact', () => {
    const st = setSort(
      setShow(setRole(setList(DEFAULT_KNOBS, 'wizard'), 'damage'), 'moved'),
      'ratio',
    );
    expect(st).toEqual(table.filters.combo.st);
  });

  it('fall back to every list, every role and level order', () => {
    expect(setList(DEFAULT_KNOBS, '').list).toBe('');
    expect(setRole(DEFAULT_KNOBS, '').role).toBe('');
    expect(setSort(DEFAULT_KNOBS, '').sort).toBe('level');
    expect(setQuery(DEFAULT_KNOBS, 'fire').q).toBe('fire');
  });
});
