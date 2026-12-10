/**
 * @fileoverview layout tests
 * @description Compares node placement, column heads and edge paths of every tree with the artifact.
 *
 * @module tests/unit/src/modules/labs-trees/domain/trees/layout
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { describe, expect, it } from 'vitest';

import { readFixture } from '@tests/fixtures/labs-trees/harness';
import {
  PAGE_DATA,
  VOCATIONS_BY_SLUG,
} from '@tests/fixtures/labs-trees/corpus';
import {
  COL_W,
  columnHeads,
  HEAD_H,
  isRootTalent,
  layoutTree,
  NODE_H,
  NODE_W,
  nodeX,
  nodeY,
  ROW_H,
  treeEdges,
} from '@/modules/labs-trees/domain/trees/layout';
import { damageDots } from '@/modules/labs-trees/domain/trees/treeView';
import type { Spec, Talent, Vocation } from '@/modules/labs-trees/domain/types';

interface LayoutGolden {
  layout: {
    spec: string;
    cols: number[];
    W: number;
    H: number;
    pos: [string, number, number][];
  }[];
  dom: {
    id: string;
    size: string;
    svg: [string, string];
    heads: [string, string][];
    edges: [string, string][];
    nodes: {
      id: string;
      style: string;
      cls: string;
      dots: [string, string][];
      name: string;
    }[];
  }[];
}

const golden = readFixture<Record<string, LayoutGolden>>(
  'trees-layout.golden.json',
);

describe('constants', () => {
  it('match the artifact', () => {
    expect([COL_W, NODE_W, ROW_H, NODE_H, HEAD_H]).toEqual([
      180, 164, 88, 76, 24,
    ]);
    expect([nodeX(0), nodeX(2), nodeY(0), nodeY(3)]).toEqual([8, 368, 24, 288]);
  });
});

describe('layoutTree, columnHeads and treeEdges', () => {
  for (const v of PAGE_DATA.vocations.filter((x) => x.specs.length))
    it(`reproduce every tree of ${v.slug}`, () => {
      const g = golden[v.slug];
      v.specs.forEach((sp, i) => {
        const L = layoutTree(v, sp);
        const exp = g.layout[i];
        expect(L.cols).toEqual(exp.cols);
        expect([L.W, L.H]).toEqual([exp.W, exp.H]);
        expect(L.positions.map((p) => [p.id, p.col, p.row])).toEqual(exp.pos);
        const dom = g.dom[i];
        expect(dom.id).toBe(`tree-${sp.slug}`);
        expect(dom.size).toBe(`width:${L.W}px;height:${L.H}px`);
        expect(dom.svg).toEqual([String(L.W), String(L.H)]);
        expect(
          columnHeads(v, L).map((h) => [
            `left:${h.left}px;width:${h.width}px`,
            h.label,
          ]),
        ).toEqual(dom.heads);
        expect(treeEdges(sp, L, new Set()).map((e) => [e.d, e.cls])).toEqual(
          dom.edges,
        );
        const pos = new Map(L.positions.map((p) => [p.id, p]));
        expect(
          sp.talents.map((t) => {
            const p = pos.get(t.id);
            return {
              id: t.id,
              style: `left:${p?.x}px;top:${p?.y}px`,
              cls: `node open${isRootTalent(sp, t.id) ? ' root' : ''}`,
              dots: damageDots(t).map((d) => [
                d.type,
                `background:var(--d-${d.stratum})`,
              ]),
              name: t.name,
            };
          }),
        ).toEqual(
          dom.nodes.map((n) => ({
            ...n,
            cls: n.cls.replace(/node (open|wait)/, 'node open'),
          })),
        );
      });
    });
});

describe('treeEdges', () => {
  it('marks soft, ruled and live lines and skips unplaced prerequisites', () => {
    const druid = VOCATIONS_BY_SLUG.revenant;
    const rime = druid.specs.find((s) => s.slug === 'rimelord') as Spec;
    const L = layoutTree(druid, rime);
    const edges = treeEdges(
      rime,
      L,
      new Set(['rimelord--rimeforged-armament']),
    );
    expect(edges.some((e) => e.cls === ' ruled live')).toBe(true);
    const t = (id: string, extra: Partial<Talent>): Talent =>
      ({
        id,
        name: id,
        spec: 'S',
        level: 3,
        first: '',
        damage: {},
        hard: [],
        soft: [],
        ruled: [],
        cost: 2,
        costWhy: '',
        ...extra,
      }) as Talent;
    const spec: Spec = {
      name: 'S',
      slug: 's',
      auto: [],
      builds: { own: 1, ownFree: 1 },
      talents: [
        t('a', {}),
        t('b', {
          soft: ['a'],
          hard: ['ghost'],
          ruled: undefined as unknown as string[],
        }),
      ],
    };
    const v = {
      ...druid,
      slotLevels: [3, 6],
      picksPerSlot: { '3': 1, '6': 1 },
    } as Vocation;
    const lay = layoutTree(v, spec);
    expect(treeEdges(spec, lay, new Set()).map((e) => e.cls)).toEqual([
      'soft  ',
    ]);
  });

  it('routes around a node in the way and draws same-column lines straight', () => {
    const v = {
      slotLevels: [3, 6, 10],
      picksPerSlot: { '3': 1, '6': 1, '10': 1 },
    } as unknown as Vocation;
    const t = (id: string, level: number, hard: string[]): Talent =>
      ({
        id,
        name: id,
        spec: 'S',
        level,
        first: '',
        damage: {},
        hard,
        soft: [],
        ruled: [],
        cost: 2,
        costWhy: '',
      }) as Talent;
    const spec: Spec = {
      name: 'S',
      slug: 's',
      auto: [],
      builds: { own: 1, ownFree: 1 },
      talents: [
        t('a', 3, []),
        t('m', 6, ['a']),
        t('z', 10, ['a']),
        t('y', 3, ['a']),
        t('lone', 20, []),
      ],
    };
    const L = layoutTree(v, spec);
    expect(L.positions.map((p) => [p.id, p.col, p.row])).toEqual([
      ['a', 0, 0],
      ['y', 0, 1],
      ['m', 1, 0],
      ['z', 2, 0],
      ['lone', 2, 2],
    ]);
    const d = treeEdges(spec, L, new Set()).map((e) => e.d);
    expect(d[0]).toBe('M172,62 C180,62 180,62 188,62');
    expect(d[1]).toBe('M172,62 L180,62 L180,106 L360,106 L360,62 L368,62');
    expect(d[2]).toBe('M90,100 L90,112');
  });
});

describe('layoutTree', () => {
  it('gives an empty tree one row', () => {
    const v = { slotLevels: [3] } as unknown as Vocation;
    const spec = { talents: [] } as unknown as Spec;
    expect(layoutTree(v, spec)).toEqual({
      positions: [],
      cols: [3],
      W: 180,
      H: 112,
    });
  });
});
