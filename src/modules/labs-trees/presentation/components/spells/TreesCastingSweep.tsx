/**
 * @fileoverview Rule sweep of the labs casting page, counted from the spell data.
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
  type Growth,
  type NamedRote,
} from '../../../domain/spells/castingRules';
import { DEFAULT_KNOBS } from '../../../domain/spells/model';
import { RAISE_VARIANTS } from '../../../domain/spells/raise';
import { barGrowth } from '../../../domain/spells/sizing';
import { loadTreesCorpus } from '../../../infrastructure/treesSource';
import { num, numbers } from './TreesCastingTables';

/**
 * Props of the rule sweep.
 *
 * @property {string} gains - Overcast step gains as fractions of one cast, joined by commas.
 * @property {string} top - Highest stored level.
 * @property {string} pace - Character levels per spell level.
 * @property {string} [peer] - Peer in the `parseTargets` format whose growth is the bar, the damage fit when absent.
 */
export interface TreesCastingRulesProps {
  gains: string;
  top: string;
  pace: string;
  peer?: string;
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
 * @param {Growth} growth - Growth of the bar.
 * @param {number} last - Highest stored level.
 * @returns {React.ReactElement[]} Rows.
 */
export function ruleRows(
  rotes: readonly NamedRote[],
  gain: string,
  growth: Growth,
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
  peer,
}: TreesCastingRulesProps): React.ReactElement => {
  const { spells } = loadTreesCorpus();
  const growth = barGrowth(spells, DEFAULT_KNOBS, Number(pace), peer);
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
