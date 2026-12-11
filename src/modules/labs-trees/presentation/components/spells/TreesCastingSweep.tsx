/**
 * @fileoverview Rule sweep and per-level tables of the labs casting page, counted from the spell data.
 *
 * @module modules/labs-trees/presentation/components/spells/TreesCastingSweep
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-11
 */

import { NUM_CELL, Table } from '@/modules/labs/presentation/stopgaps/Table';
import {
  bestBuys,
  damageRotes,
  fitGrowth,
  nativeByLevel,
  overBudget,
  overNative,
  type Build,
  type NamedRote,
} from '../../../domain/spells/castingRules';
import {
  levelRows,
  parsePlacements,
  stretchDamage,
  type CasterKnobs,
} from '../../../domain/spells/celerity';
import { DEFAULT_KNOBS } from '../../../domain/spells/model';
import { RAISE_VARIANTS } from '../../../domain/spells/raise';
import { loadTreesCorpus } from '../../../infrastructure/treesSource';
import { num, numbers, numCells, numHeads } from './TreesCastingTables';

/**
 * Props of the rule sweep.
 *
 * @property {string} gains - Overcast step gains as fractions of one cast, joined by commas.
 * @property {string} top - Highest stored level.
 * @property {string} pace - Character levels per spell level.
 */
export interface TreesCastingRulesProps {
  gains: string;
  top: string;
  pace: string;
}

/**
 * Props of the per-level table.
 *
 * @property {string} pace - Vocation levels per spell level.
 * @property {string} cap - Highest spell level.
 * @property {string} score - Casting score.
 * @property {string} placement - One placement in the `parsePlacements` format.
 * @property {string} perUse - Extra casts one use burns.
 * @property {string} add - Attunement a rote costs above its level.
 * @property {string} rounds - Shortest and longest fight in rounds.
 * @property {string} fights - Fights per Recovery.
 * @property {string} levels - Last vocation level.
 * @property {string} casts - Casts of the 1st-level rote.
 * @property {string} dart - Damage of one cast of the 1st-level rote.
 * @property {string} mark - Level to mark.
 */
export interface TreesCastingLevelsProps {
  pace: string;
  cap: string;
  score: string;
  placement: string;
  perUse: string;
  add: string;
  rounds: string;
  fights: string;
  levels: string;
  casts: string;
  dart: string;
  mark: string;
}

/**
 * Cast loss labels.
 *
 * @constant LOSS
 * @type {Readonly<Record<string, string>>}
 */
export const LOSS: Readonly<Record<string, string>> = {
  flat: '1 per level',
  none: 'none',
  ratio: 'by price',
};

/**
 * Step target labels.
 *
 * @constant STEP_ON
 * @type {Readonly<Record<string, string>>}
 */
const STEP_ON: Readonly<Record<string, string>> = {
  cast: 'each cast',
  rote: 'the rote',
};

/**
 * Reads the caster knobs of the per-level props.
 *
 * @function casterKnobs
 * @param {TreesCastingLevelsProps} props - Per-level props.
 * @returns {CasterKnobs} Knobs.
 */
export function casterKnobs(
  props: Omit<TreesCastingLevelsProps, 'rounds' | 'fights' | 'dart' | 'mark'>,
): CasterKnobs {
  return {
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
}

/**
 * Describes a build and the bar it is held against.
 *
 * @function buildText
 * @param {Build | null} b - Build, or null.
 * @returns {string} Text.
 */
function buildText(b: Build | null): string {
  return b
    ? `${b.name} ${b.level}→${b.to}: ${num(b.value)} against ${num(b.bar)}`
    : 'none';
}

/**
 * Formats a range.
 *
 * @function range
 * @param {number} a - Low end.
 * @param {number} b - High end.
 * @returns {string} Text.
 */
function range(a: number, b: number): string {
  return `${num(a)}–${num(b)}`;
}

/**
 * Rule table headings.
 *
 * @constant RULE_HEADS
 * @type {readonly string[]}
 */
const RULE_HEADS: readonly string[] = [
  'Cast loss',
  'Step adds to',
  'Rote price',
  'Step gain',
  'Outgrows native',
  'Worst',
  'Over its attunement',
  'Worst',
  'Top levels a 1st-level rote wins',
  'Best buys',
];

/**
 * Renders the rule table around its rows.
 *
 * @function ruleTable
 * @param {React.ReactNode} rows - Table rows.
 * @returns {React.ReactElement} Rule table.
 */
export function ruleTable(rows: React.ReactNode): React.ReactElement {
  return (
    <Table>
      <thead>
        <tr>
          {RULE_HEADS.map((h, i) => (
            <th key={i}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>{rows}</tbody>
    </Table>
  );
}

/**
 * Renders one row per raise variant for one set of rotes.
 *
 * @function ruleRows
 * @param {readonly NamedRote[]} rotes - Rotes.
 * @param {string} gain - Step gain label.
 * @param {number} growth - Damage growth of the fit per spell level.
 * @param {number} last - Highest stored level.
 * @returns {React.ReactElement[]} Rows.
 */
export function ruleRows(
  rotes: readonly NamedRote[],
  gain: string,
  growth: number,
  last: number,
): React.ReactElement[] {
  return RAISE_VARIANTS.map((v) => {
    const native = overNative(rotes, growth, v, last);
    const budget = overBudget(rotes, v, last);
    const buys = bestBuys(rotes, v, last);
    return (
      <tr key={`${gain}${v.loss}${v.stepOn}${v.add}`}>
        <td>{LOSS[v.loss]}</td>
        <td>{STEP_ON[v.stepOn]}</td>
        <td>{v.add ? `level + ${v.add}` : 'level'}</td>
        <td className={NUM_CELL}>{gain}</td>
        <td className={NUM_CELL}>
          {native.failed} of {native.checked}
        </td>
        <td>{buildText(native.worst)}</td>
        <td className={NUM_CELL}>
          {budget.failed} of {budget.checked}
        </td>
        <td>{buildText(budget.worst)}</td>
        <td className={NUM_CELL}>
          {buys.filter((b) => b.level === 1).length} of {last}
        </td>
        <td>
          {[...new Set(buys.map((b) => `${b.name} (${b.to})`))].join(', ')}
        </td>
      </tr>
    );
  });
}

/**
 * Renders the counterexample search of every raise variant at each step gain.
 *
 * @param {TreesCastingRulesProps} props - Gains, top level and pace.
 * @returns {React.ReactElement} Rule table.
 */
export const TreesCastingRules = ({
  gains,
  top,
  pace,
}: TreesCastingRulesProps): React.ReactElement => {
  const { spells } = loadTreesCorpus();
  const growth = fitGrowth(spells, DEFAULT_KNOBS, Number(pace));
  return ruleTable(
    numbers(gains).flatMap((gain) =>
      ruleRows(
        damageRotes(spells, DEFAULT_KNOBS, gain),
        `+${Math.round(gain * 100)}%`,
        growth,
        Number(top),
      ),
    ),
  );
};

/**
 * Renders what a caster's attunement buys at every level, top-level rotes against 1st-level ones.
 *
 * @param {TreesCastingLevelsProps} props - Caster, placement and fight knobs.
 * @returns {React.ReactElement} Per-level table.
 */
export const TreesCastingLevels = (
  props: TreesCastingLevelsProps,
): React.ReactElement => {
  const native = nativeByLevel(loadTreesCorpus().spells, DEFAULT_KNOBS);
  const [short, long] = numbers(props.rounds);
  const fights = Number(props.fights);
  const side = (casts: number, perCast: number, k: number): string[] => [
    String(casts),
    num(Math.min(k, casts) * perCast),
    range(
      Math.min(casts, k * short) * perCast,
      Math.min(casts, k * long) * perCast,
    ),
    String(Math.ceil(casts / k)),
  ];
  return (
    <Table>
      {numHeads([
        'Level',
        'Attunement',
        'Top spell level',
        'Casts a turn',
        'Top rotes: casts',
        'a turn',
        'a fight',
        'turns to empty',
        '1st-level rotes: casts',
        'a turn',
        'a fight',
        'turns to empty',
        'Recovery gain of the mass cast',
      ])}
      <tbody>
        {levelRows(casterKnobs(props)).map(
          ({ level, budget, top, perTurn: k, tall, wide }) => {
            const gain = (turns: number): number =>
              stretchDamage(tall.casts, native[top], k, turns, native[0]) -
              stretchDamage(tall.casts, native[top], 1, turns, native[0]);
            return (
              <tr key={level}>
                <td className={NUM_CELL}>
                  {String(level) === props.mark ? (
                    <strong>{level}</strong>
                  ) : (
                    level
                  )}
                </td>
                {numCells([
                  budget,
                  top,
                  k,
                  ...side(tall.casts, native[top], k),
                  ...side(wide.casts, Number(props.dart), k),
                  range(gain(fights * short), gain(fights * long)),
                ])}
              </tr>
            );
          },
        )}
      </tbody>
    </Table>
  );
};

/**
 * Renders the typical damage per cast of a spell level.
 *
 * @param {{level: string}} props - Spell level.
 * @returns {React.ReactElement} Number text.
 */
export const TreesNativeDamage = ({
  level,
}: {
  level: string;
}): React.ReactElement => (
  <>
    {num(nativeByLevel(loadTreesCorpus().spells, DEFAULT_KNOBS)[Number(level)])}
  </>
);

/**
 * Renders the damage growth of the fit per spell level.
 *
 * @param {{pace: string}} props - Character levels per spell level.
 * @returns {React.ReactElement} Number text.
 */
export const TreesFitGrowth = ({
  pace,
}: {
  pace: string;
}): React.ReactElement => (
  <>
    {fitGrowth(loadTreesCorpus().spells, DEFAULT_KNOBS, Number(pace)).toFixed(
      2,
    )}
  </>
);
