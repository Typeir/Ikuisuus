/**
 * @fileoverview Per-level table and charts of the labs casting page, under the attunement limit of one casting.
 *
 * @module modules/labs-trees/presentation/components/spells/TreesCastingLevels
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-11
 */

import type { LadderLineInput } from '@/modules/labs-economy/domain/charts/ladder';
import { NUM_CELL, Table } from '@/modules/labs/presentation/stopgaps/Table';
import { nativeByLevel } from '../../../domain/spells/castingRules';
import {
  levelRows,
  parsePlacements,
  stretchDamage,
  type CasterKnobs,
} from '../../../domain/spells/celerity';
import { parseTargets } from '../../../domain/spells/health';
import { DEFAULT_KNOBS } from '../../../domain/spells/model';
import { cantripAt } from '../../../domain/spells/scaling';
import { limitSteps, peerCasts } from '../../../domain/spells/sizing';
import { loadTreesCorpus } from '../../../infrastructure/treesSource';
import { coloured, ladder, type ChartLabels } from './TreesCastingCharts';
import { num, numbers, numCells } from './TreesCastingTables';

/**
 * Caster props the per-level views share.
 *
 * @property {string} pace - Vocation levels per spell level.
 * @property {string} cap - Highest spell level.
 * @property {string} score - Casting score.
 * @property {string} placement - One placement in the `parsePlacements` format.
 * @property {string} perUse - Extra casts one use burns.
 * @property {string} add - Attunement a rote costs above its level.
 * @property {string} limit - Attunement limit in the `limitSteps` format.
 * @property {string} levels - Last vocation level.
 * @property {string} casts - Casts of the 1st-level rote.
 * @property {string} [peer] - Peer in the `parseTargets` format that sizes the native cast, the spell read when absent.
 */
export interface CasterProps {
  pace: string;
  cap: string;
  score: string;
  placement: string;
  perUse: string;
  add: string;
  limit: string;
  levels: string;
  casts: string;
  peer?: string;
}

/**
 * Props of the per-level table.
 *
 * @property {string} rounds - Shortest and longest fight in rounds.
 * @property {string} fights - Fights per Recovery.
 * @property {string} dart - Damage of one cast of the 1st-level rote.
 * @property {string} mark - Level to mark.
 * @property {string} cantripSteps - Levels a cantrip steps at.
 * @property {string} cantripGain - Share of its base one cantrip step adds.
 */
export interface TreesCastingLevelsProps extends CasterProps {
  rounds: string;
  fights: string;
  dart: string;
  mark: string;
  cantripSteps: string;
  cantripGain: string;
}

/**
 * Props of the per-level chart.
 *
 * @property {string} dart - Damage of one cast of the 1st-level rote.
 * @property {'turn' | 'empty'} show - Damage a turn, or turns to empty.
 * @property {string} names - Names of the top-rote, 1st-level and single-cast lines, joined by `;`.
 */
export interface TreesLevelsChartProps extends ChartLabels, CasterProps {
  dart: string;
  show: 'turn' | 'empty';
  names: string;
}

/**
 * Reads the caster knobs of the shared props.
 *
 * @function casterKnobs
 * @param {CasterProps} props - Caster props.
 * @returns {CasterKnobs} Knobs.
 */
export function casterKnobs(props: CasterProps): CasterKnobs {
  const caster = {
    pace: Number(props.pace),
    cap: Number(props.cap),
    score: Number(props.score),
    placement: parsePlacements(props.placement)[0],
    perUse: Number(props.perUse),
    add: Number(props.add),
    levels: Number(props.levels),
    topCasts: DEFAULT_KNOBS.base,
    wideCasts: Number(props.casts),
  };
  return { ...caster, limit: limitSteps(props.limit, caster) };
}

/**
 * Reads the damage of one native cast by spell level, cantrips under 0.
 *
 * @function nativeCasts
 * @param {CasterProps} props - Caster props.
 * @returns {Record<number, number>} Spell read medians, with each spell level sized at the peer when one is given.
 */
export function nativeCasts(props: CasterProps): Record<number, number> {
  const read = nativeByLevel(loadTreesCorpus().spells, DEFAULT_KNOBS);
  return props.peer
    ? {
        ...read,
        ...peerCasts(parseTargets(props.peer)[0], Number(props.cap)),
      }
    : read;
}

/**
 * Formats a range as one number when both ends match.
 *
 * @function range
 * @param {number} a - Low end.
 * @param {number} b - High end.
 * @returns {string} Text.
 */
export function range(a: number, b: number): string {
  return num(a) === num(b) ? num(a) : `${num(a)}–${num(b)}`;
}

/**
 * Column headings of one loadout.
 *
 * @constant SIDE_HEADS
 * @type {readonly string[]}
 */
const SIDE_HEADS: readonly string[] = [
  'casts held',
  'casts a turn',
  'damage a turn',
  'damage a fight',
  'turns to empty',
  'Recovery gain',
];

/**
 * Headings that span both heading rows.
 *
 * @constant LEAD_HEADS
 * @type {readonly string[]}
 */
const LEAD_HEADS: readonly string[] = [
  'Level',
  'Attunement',
  'Top spell level',
  'Casts a turn allowed',
  'Limit of one casting',
];

/**
 * Renders the two heading rows of the per-level table.
 *
 * @function levelHeads
 * @returns {React.ReactElement} Table head.
 */
function levelHeads(): React.ReactElement {
  return (
    <thead>
      <tr>
        {LEAD_HEADS.map((h, i) => (
          <th key={i} rowSpan={2} className={NUM_CELL}>
            {h}
          </th>
        ))}
        <th colSpan={SIDE_HEADS.length}>Top-level rotes</th>
        <th colSpan={SIDE_HEADS.length}>1st-level rotes</th>
      </tr>
      <tr>
        {[...SIDE_HEADS, ...SIDE_HEADS].map((h, i) => (
          <th key={i} className={NUM_CELL}>
            {h}
          </th>
        ))}
      </tr>
    </thead>
  );
}

/**
 * Renders what a caster's attunement buys at every level, top-level rotes against 1st-level ones.
 *
 * @param {TreesCastingLevelsProps} props - Caster, placement, limit and fight knobs.
 * @returns {React.ReactElement} Per-level table.
 */
export const TreesCastingLevels = (
  props: TreesCastingLevelsProps,
): React.ReactElement => {
  const native = nativeCasts(props);
  const [short, long] = numbers(props.rounds);
  const fights = Number(props.fights);
  const side = (
    casts: number,
    perCast: number,
    k: number,
    cantrip: number,
  ): string[] => {
    const gain = (turns: number): number =>
      stretchDamage(casts, perCast, k, turns, cantrip) -
      stretchDamage(casts, perCast, 1, turns, cantrip);
    return [
      String(casts),
      String(k),
      num(Math.min(k, casts) * perCast),
      range(
        Math.min(casts, k * short) * perCast,
        Math.min(casts, k * long) * perCast,
      ),
      String(Math.ceil(casts / k)),
      range(gain(fights * short), gain(fights * long)),
    ];
  };
  return (
    <Table>
      {levelHeads()}
      <tbody>
        {levelRows(casterKnobs(props)).map((r) => {
          const cantrip = cantripAt(
            native[0],
            numbers(props.cantripSteps),
            Number(props.cantripGain),
            r.level,
          );
          return (
            <tr key={r.level}>
              <td className={NUM_CELL}>
                {String(r.level) === props.mark ? (
                  <strong>{r.level}</strong>
                ) : (
                  r.level
                )}
              </td>
              {numCells([
                r.budget,
                r.top,
                r.perTurn,
                Number.isFinite(r.limit) ? r.limit : 'none',
                ...side(r.tall.casts, native[r.top], r.tallTurn, cantrip),
                ...side(r.wide.casts, Number(props.dart), r.wideTurn, cantrip),
              ])}
            </tr>
          );
        })}
      </tbody>
    </Table>
  );
};

/**
 * Renders the damage of a turn or the turns to empty at every level.
 *
 * @param {TreesLevelsChartProps} props - Caster, placement, limit and labels.
 * @returns {React.ReactElement} Per-level chart.
 */
export const TreesLevelsChart = (
  props: TreesLevelsChartProps,
): React.ReactElement => {
  const native = nativeCasts(props);
  const rows = levelRows(casterKnobs(props));
  const [tall, wide, single] = props.names.split(';');
  const dart = Number(props.dart);
  const turn = props.show === 'turn';
  const lines: Omit<LadderLineInput, 'colour'>[] = [
    {
      name: tall,
      values: rows.map((r) =>
        turn
          ? Math.min(r.tallTurn, r.tall.casts) * native[r.top]
          : Math.ceil(r.tall.casts / r.tallTurn),
      ),
    },
    {
      name: wide,
      values: rows.map((r) =>
        turn
          ? Math.min(r.wideTurn, r.wide.casts) * dart
          : Math.ceil(r.wide.casts / r.wideTurn),
      ),
    },
    {
      name: single,
      dashed: true,
      values: rows.map((r) => (turn ? native[r.top] : null)),
    },
  ];
  return ladder({
    categories: rows.map((r) => String(r.level)),
    log: turn,
    format: 'num0',
    yLabel: props.yLabel,
    xLabel: props.xLabel,
    ariaLabel: props.ariaLabel,
    lines: coloured(lines),
  });
};
