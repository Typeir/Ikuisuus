/**
 * @fileoverview Rebuilds the artifact's extracted vocation view from the labs-trees view models.
 * @description Shared by the labs-trees golden tests; field shapes match the throwaway generator's extraction.
 *
 * @module tests/fixtures/labs-trees/harness
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import {
  bankLine,
  freeButton,
  nextLevelButton,
  pickSlots,
  pointsSteps,
  specOptions,
} from '@/modules/labs-trees/domain/trees/picker';
import {
  budgetOf,
  costLookup,
  ptsOf,
} from '@/modules/labs-trees/domain/trees/points';
import {
  changedCostIds,
  vocStateOf,
} from '@/modules/labs-trees/domain/trees/state';
import {
  costTitle,
  treeSections,
} from '@/modules/labs-trees/domain/trees/treeView';
import {
  COST_OPTIONS,
  damageBars,
  formBars,
  pointsBox,
  priceRows,
  vocationFlags,
  vocationHeader,
} from '@/modules/labs-trees/domain/trees/vocation';
import { VOCATION_COPY as C } from './copy';
import type {
  DraftCost,
  PointBuildCount,
  TreesState,
  Vocation,
} from '@/modules/labs-trees/domain/types';

export const FIXTURE_DIR = resolve(process.cwd(), 'src/labs/.fixtures/trees');

export function readFixture<T>(rel: string): T {
  return JSON.parse(readFileSync(resolve(FIXTURE_DIR, rel), 'utf8')) as T;
}

/**
 * Returns the artifact text of the spell-tier screen, joined from its split parts.
 */
export function spellsGoldenText(): string {
  const { textParts } = readFixture<{ textParts: number }>(
    'ui/route-spells.json',
  );
  return Array.from(
    { length: textParts },
    (_, i) =>
      readFixture<{ text: string }>(`ui/route-spells.text.${i + 1}.json`).text,
  ).join('');
}

export type ExtractedView = Record<string, unknown>;

function lede(v: Vocation): string {
  if (!v.specs.length)
    return `${v.name}The Shaman lists its ${v.specLabel} at levels ${v.listedLevels.join(', ')}, but there are no specialisation files yet, so there are no trees to draw.`;
  const h = vocationHeader(v);
  return `${h.name} ${h.trees} ${h.treeWord}, ${h.talents} talents, ${h.picks} picks (levels ${h.pickLevels}). With every tree open: ${h.cross} distinct builds.`;
}

function summaryCards(v: Vocation): { cards: string[]; bars: string[][][] } {
  const aspects = v.aspects.length
    ? v.aspects.map((a) => `${C.claude}${a.group} ${a.why}`).join('')
    : 'No candidate yet.';
  const dmg = damageBars(v);
  const forms = formBars(v);
  const dmgText = dmg.length
    ? dmg.map((b) => `${b.key} ${b.stratum}${b.n}`).join('')
    : 'No typed damage in the specialisation features.';
  const formText = forms
    ? forms.map((b) => `${b.key}${b.n}`).join('')
    : 'No spell list.';
  return {
    cards: [
      `Aspect candidates${aspects}`,
      `Damage in its talents${dmgText}`,
      `Its spell list by form${v.spellCount ? ' (' + v.spellCount + ' spells)' : ''}${formText}`,
    ],
    bars: [
      [],
      dmg.map((b) => [
        `${b.key} ${b.stratum}${b.n}`,
        `width:${b.width}%;background:var(--d-${b.stratum})`,
      ]),
      (forms ?? []).map((b) => [`${b.key}${b.n}`, `width:${b.width}%`]),
    ],
  };
}

function flags(v: Vocation): [string, string][] {
  const f = vocationFlags(v);
  const out: [string, string][] = [];
  if (f.stuck.length)
    out.push([
      'flag',
      `Can't fill their own picks: ${f.stuck.join(', ')}. They hand out fewer features at some level than the vocation's median, so they need a free pick or a borrowed talent.`,
    ]);
  if (f.extendedAssault.length)
    out.push([
      'flag',
      `Extended Assault is a talent here (${f.extendedAssault.join(', ')}). With trees open, anyone in the vocation can take it.`,
    ]);
  if (f.excluded.length)
    out.push(['flag', `Beyond the last pick level: ${f.excluded.join(', ')}.`]);
  if (f.standaloneCaps.length)
    out.push([
      'note',
      `Last-level talents with no prerequisite, which can be borrowed on their own: ${f.standaloneCaps.join(', ')}.`,
    ]);
  return out;
}

/**
 * Builds the extracted view of a vocation page from the view models.
 */
export function buildVocationView(
  v: Vocation,
  state: TreesState,
  draft: Readonly<Record<string, DraftCost>>,
  cache: Map<string, PointBuildCount>,
  full: boolean,
): ExtractedView {
  const out: ExtractedView = { lede: lede(v) };
  const summary = summaryCards(v);
  const points = state.pricing === 'points';
  const cost = costLookup(draft, state.costs);
  const budget = budgetOf(v, state.budget, cost);
  const box =
    v.specs.length && points
      ? pointsBox(v, budget, state.budget, cost, cache)
      : null;
  const boxCards = box
    ? [
        `${C.budget}${box.levels.map((l) => `${C.level} ${l.level}+${l.gain}`).join('')}${C.total}${box.total}`,
        `${C.ownPath}${box.fits.map((f) => `${f.name}: ${f.label}`).join('')}`,
        `${C.buildsWithPoints}${C.anyTree}${box.anyTree}${C.tiers[0]}${box.tiers[0]}${C.tiers[1]}${box.tiers[1]}${C.tiers[2]}${box.tiers[2]}`,
      ]
    : [];
  if (full) {
    out.cards = v.specs.length ? [...summary.cards, ...boxCards] : [];
    out.bars = v.specs.length
      ? [...summary.bars, ...boxCards.map(() => [])]
      : [];
  }
  const nerfed =
    box && box.nerfed.length
      ? [['flag', `${C.nerfed} ${box.nerfed.join(', ')}${C.nerfedTail}`]]
      : [];
  out.flags = v.specs.length ? [...flags(v), ...nerfed] : [];
  out.claude = box
    ? [`${C.claude}${C.pointsNote}${C.budgetWhy[state.budget]}.`]
    : [];
  out.pointsCards = boxCards;
  out.pointsCardShort = box
    ? box.fits.filter((f) => f.fit.short > 0).map((f) => f.label)
    : [];
  if (!v.specs.length) return out;
  const vs = vocStateOf(state, v);
  const pts = ptsOf(vs);
  out.pressed = [
    ['any', String(state.mode === 'any')],
    ['own', String(state.mode === 'own')],
    ['picks', String(state.pricing === 'picks')],
    ['points', String(state.pricing === 'points')],
    ...(points
      ? [
          ['median', String(state.budget === 'median')],
          ['max', String(state.budget === 'max')],
        ]
      : []),
  ];
  out.specSel =
    state.mode === 'own'
      ? specOptions(v, vs).map((o) => [o.slug, o.selected, o.name])
      : null;
  out.slots = points
    ? pointsSteps(v, pts, budget).map((s) => ({
        cls: s.cls,
        lv: s.levelLabel,
        text: s.text,
        disabled: s.disabled,
        title: s.title,
        undo: null,
        lvl: String(s.index),
      }))
    : pickSlots(v, vs, state.mode).map((s) => {
        const button = s.kind === 'free' || s.kind === 'talent';
        const cls =
          s.kind === 'next'
            ? 'slot empty next'
            : s.kind === 'empty'
              ? 'slot empty'
              : s.kind === 'free'
                ? 'slot isfree'
                : s.borrowed
                  ? 'slot borrow'
                  : 'slot';
        return {
          cls,
          lv: s.levelLabel,
          text: s.text,
          disabled: false,
          title: button ? C.undo : null,
          undo: button ? String(s.index) : null,
          lvl: null,
        };
      });
  const free = freeButton(v, vs);
  const next = nextLevelButton(v, pts, budget);
  out.free = points ? null : [free.label, free.disabled];
  out.next = points ? [next.label, next.disabled] : null;
  out.bank = points ? bankLine(v, pts, budget, cost).label : null;
  out.trees = treeSections(v, state, cost, cache).map((t) => ({
    id: `tree-${t.slug}`,
    name: t.name,
    meta: t.meta.text,
    metaShort: t.meta.short,
    autos: t.autos.length ? `${C.granted} ${t.autos.join(', ')}` : null,
    nodes: t.nodes.map((n) =>
      [
        n.id,
        `node ${n.state.cls}${n.root ? ' root' : ''}`,
        n.state.text,
        n.cost === null
          ? null
          : `${n.cost}/${costTitle(n.cost)}/cost c${n.cost}`,
        n.state.cls === 'open' ? '0' : '-1',
        String(n.state.cls !== 'open'),
      ].join('|'),
    ),
    live: t.edges.map((e) => e.cls).join(';'),
  }));
  if (points) {
    const mine = changedCostIds(state.costs, draft).length;
    out.pricesNote = `${C.pricesNote}${mine ? ' ' + mine + C.changedTail : ''}`;
    out.priceButtons = [
      ['copyCosts', !mine],
      ['resetCosts', !mine],
    ];
    out.prices = priceRows(v, draft, state.costs, cost).map((r) =>
      [
        r.id,
        String(r.cost),
        COST_OPTIONS.map((o) => (o.value === r.cost ? '*' : '') + o.label).join(
          ',',
        ),
        r.spec,
        String(r.level),
        r.name,
        r.changed
          ? `${C.yours} (${C.draftWas} ${r.draftCost})`
          : `${C.claudeSays} ${r.why}`,
      ].join('|'),
    );
  }
  return out;
}

/**
 * Replaces `=` placeholders of deduplicated fields with the last full value.
 */
export function undedupe(views: ExtractedView[]): ExtractedView[] {
  const last: Record<string, unknown> = {};
  return views.map((v) => {
    const out: ExtractedView = { ...v };
    for (const [k, val] of Object.entries(v)) {
      if (val === '=') out[k] = last[k];
      else last[k] = val;
    }
    return out;
  });
}
