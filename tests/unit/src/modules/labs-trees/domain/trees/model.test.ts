/**
 * @fileoverview model tests
 * @description Covers lookups, labels and node states of the talent-tree model.
 *
 * @module tests/unit/src/modules/labs-trees/domain/trees/model
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { describe, expect, it } from 'vitest';

import { PAGE_DATA } from '@tests/fixtures/labs-trees/corpus';
import {
  byId,
  byIdAny,
  fmtCount,
  nodeState,
  nodeStatePts,
  pickLevelsLabel,
  qualifies,
  range,
  STRATUM,
  talentOwners,
  talentsOf,
  vocationsBySlug,
} from '@/modules/labs-trees/domain/trees/model';
import type {
  Talent,
  TreeTalent,
  Vocation,
  VocState,
} from '@/modules/labs-trees/domain/types';

/**
 * Builds a talent with the given id, level and hard prerequisites.
 *
 * @function talent
 * @param {string} id - Talent id.
 * @param {number} level - Talent level.
 * @param {string[]} hard - Hard prerequisite ids.
 * @returns {Talent} Talent.
 */
function talent(id: string, level: number, hard: string[] = []): Talent {
  return { id, name: id.toUpperCase(), level, hard } as unknown as Talent;
}

const voc = {
  slug: 'v',
  name: 'Vee',
  slotLevels: [3, 6],
  picksPerSlot: { 3: 2, 6: 1 },
  slots: [3, 3, 6],
  specs: [
    {
      name: 'Alpha',
      slug: 'a',
      talents: [
        talent('a1', 3),
        talent('a2', 6, ['a1']),
        talent('a3', 3, ['a1', 'ghost']),
      ],
    },
    { name: 'Beta', slug: 'b', talents: [talent('b1', 3)] },
  ],
} as unknown as Vocation;

const tt = (id: string): TreeTalent => byId(voc, id) as TreeTalent;
const vs = (picks: string[], pts?: VocState['pts']): VocState => ({
  spec: 'a',
  picks,
  pts,
});
const flat = () => 2;

describe('lookups', () => {
  it('keys vocations by slug as a plain object', () => {
    const by = vocationsBySlug(PAGE_DATA.vocations);
    expect(Object.keys(by)).toEqual(PAGE_DATA.vocations.map((v) => v.slug));
    expect(Object.getPrototypeOf(by)).toBe(Object.prototype);
  });

  it('tags talents with their tree and finds them by id', () => {
    expect(talentsOf(voc).map((t) => `${t.specSlug}:${t.id}`)).toEqual([
      'a:a1',
      'a:a2',
      'a:a3',
      'b:b1',
    ]);
    expect(byId(voc, 'b1')?.specSlug).toBe('b');
    expect(byId(voc, 'zz')).toBeUndefined();
  });

  it('finds the owner of a talent across vocations or falls back to the id', () => {
    expect(byIdAny([voc], 'a2')).toEqual({
      voc: 'Vee',
      spec: 'Alpha',
      name: 'A2',
    });
    expect(byIdAny([voc], 'zz')).toEqual({ voc: '?', spec: '?', name: 'zz' });
    expect(talentOwners([voc, voc]).b1).toEqual({
      voc: 'Vee',
      spec: 'Beta',
      name: 'B1',
    });
  });

  it('maps damage types to strata', () => {
    expect(STRATUM.fire).toBe('elemental');
    expect(STRATUM.holy).toBe('akashic');
  });
});

describe('labels', () => {
  it('formats ranges', () => {
    expect(range([])).toBe('–');
    expect(range([4, 4])).toBe('4');
    expect(range([7, 2, 5])).toBe('2–7');
  });

  it('formats build counts', () => {
    expect(fmtCount({ count: 12345, capped: false })).toBe('12,345');
    expect(fmtCount({ count: 2000000, capped: true })).toBe('2,000,000+');
  });

  it('marks pick levels with several picks', () => {
    expect(pickLevelsLabel(voc)).toBe('3×2, 6');
  });
});

describe('qualifies', () => {
  it('checks level, taken and hard prerequisites', () => {
    expect(qualifies(voc, tt('a1'), 0, new Set())).toBe(true);
    expect(qualifies(voc, tt('a1'), 0, new Set(['a1']))).toBe(false);
    expect(qualifies(voc, tt('a2'), 2, new Set())).toBe(false);
    expect(qualifies(voc, tt('a2'), 2, new Set(['a1']))).toBe(true);
    expect(qualifies(voc, tt('a2'), 0, new Set(['a1']))).toBe(false);
  });
});

describe('nodeState', () => {
  it('returns every state of the picks model', () => {
    const taken = new Set(['a1']);
    expect(nodeState(voc, vs(['a1']), tt('a1'), taken, 1, 'own')).toEqual({
      cls: 'taken',
      text: 'Taken at level 3',
    });
    expect(nodeState(voc, vs(['a1']), tt('b1'), taken, 1, 'own')).toEqual({
      cls: 'other',
      text: 'Another tree',
    });
    expect(nodeState(voc, vs(['a1']), tt('b1'), taken, -1, 'any')).toEqual({
      cls: 'wait',
      text: 'Every pick is made',
    });
    expect(nodeState(voc, vs(['a1']), tt('b1'), taken, 1, 'any')).toEqual({
      cls: 'open',
      text: 'Take at level 3',
    });
    expect(nodeState(voc, vs([]), tt('a3'), new Set(), 0, 'own')).toEqual({
      cls: 'wait',
      text: 'Needs A1, ghost',
    });
    expect(nodeState(voc, vs(['a1']), tt('a2'), taken, 1, 'own')).toEqual({
      cls: 'wait',
      text: 'From level 6',
    });
  });
});

describe('nodeStatePts', () => {
  const budget = [3, 2];

  it('returns every state of the points model', () => {
    const pts = { lvl: 0, buys: [{ id: 'a1', at: 0 }] };
    const taken = new Set(['a1']);
    expect(
      nodeStatePts(voc, vs([], pts), tt('a1'), taken, budget, 'own', flat),
    ).toEqual({
      cls: 'taken',
      text: 'Bought at level 3',
    });
    expect(
      nodeStatePts(voc, vs([], pts), tt('b1'), taken, budget, 'own', flat),
    ).toEqual({
      cls: 'other',
      text: 'Another tree',
    });
    expect(
      nodeStatePts(voc, vs([], pts), tt('a2'), taken, budget, 'own', flat),
    ).toEqual({
      cls: 'wait',
      text: 'From level 6',
    });
    expect(
      nodeStatePts(voc, vs([]), tt('a3'), new Set(), budget, 'own', flat),
    ).toEqual({
      cls: 'wait',
      text: 'Needs A1, ghost',
    });
    expect(
      nodeStatePts(voc, vs([], pts), tt('b1'), taken, budget, 'any', flat),
    ).toEqual({
      cls: 'wait',
      text: 'Costs 2, you have 1',
    });
    expect(
      nodeStatePts(voc, vs([]), tt('b1'), new Set(), budget, 'any', flat),
    ).toEqual({
      cls: 'open',
      text: 'Buy for 2',
    });
  });

  it('throws on a taken id without a buy, as the artifact does', () => {
    expect(() =>
      nodeStatePts(voc, vs([]), tt('a1'), new Set(['a1']), budget, 'own', flat),
    ).toThrow(TypeError);
  });
});
