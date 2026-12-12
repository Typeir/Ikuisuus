/**
 * @fileoverview Views of the labs page that measures casts against hit points.
 *
 * @module modules/labs-trees/presentation/components/spells/TreesHealthCharts
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-11
 */

import { NUM_CELL, Table } from '@/modules/labs/presentation/stopgaps/Table';
import {
  gridDamage,
  hitPoints,
  parseTargets,
  stepToKill,
  tierLevel,
  type HpRule,
} from '../../../domain/spells/health';
import { raisedCasts, raisedTotal } from '../../../domain/spells/raise';
import { addedCast } from '../../../domain/spells/scaling';
import { coloured, ladder, type ChartLabels } from './TreesCastingCharts';
import { num, numbers, numCells, numHeads } from './TreesCastingTables';
import { fitByLevel } from './TreesScalingCharts';

/**
 * Props every view against one target shares.
 *
 * @property {HpRule} rule - Hit point rule.
 * @property {string} target - One target in the `parseTargets` format.
 * @property {string} perCast - Damage of one cast at spell level 1.
 * @property {string} top - Highest spell level.
 * @property {string} pace - Levels per spell level.
 */
export interface AgainstProps {
  rule: HpRule;
  target: string;
  perCast: string;
  top: string;
  pace: string;
}

/**
 * Props of the hit point chart.
 *
 * @property {HpRule} rule - Hit point rule.
 * @property {string} targets - Targets in the `parseTargets` format.
 * @property {string} levels - Last level.
 */
export interface TreesHpChartProps extends ChartLabels {
  rule: HpRule;
  targets: string;
  levels: string;
}

/**
 * Props of the casts-to-kill chart.
 *
 * @property {string} adds - Casts' worth one stored level adds, one line each.
 * @property {string} names - Names of the fit and median lines, joined by `;`.
 */
export interface TreesKillChartProps extends ChartLabels, AgainstProps {
  adds: string;
  names: string;
}

/**
 * Props of the casts-to-kill table.
 *
 * @property {string} casts - Casts of the rote at spell level 1.
 * @property {string} step - Casts' worth one stored level adds as written.
 */
export interface TreesKillTableProps extends AgainstProps {
  casts: string;
  step: string;
}

/**
 * Props of the two-axis table.
 *
 * @property {string} storeStep - Casts' worth one stored level adds.
 * @property {string} levelSteps - Vocation levels the cast steps at.
 * @property {string} levelGain - Share of the cast one such step adds.
 */
export interface TreesGridTableProps extends AgainstProps {
  storeStep: string;
  levelSteps: string;
  levelGain: string;
}

/**
 * Lists the spell levels with the hit points of the target when each is first held.
 *
 * @function tierHp
 * @param {AgainstProps} props - Rule, target and spell levels.
 * @returns {Array<{tier: number, level: number, hp: number}>} One entry per spell level.
 */
export function tierHp(
  props: AgainstProps,
): Array<{ tier: number; level: number; hp: number }> {
  const [target] = parseTargets(props.target);
  return Array.from({ length: Number(props.top) }, (_, i) => {
    const level = tierLevel(i + 1, Number(props.pace));
    return { tier: i + 1, level, hp: hitPoints(props.rule, target, level) };
  });
}

/**
 * Formats a share as a whole percentage.
 *
 * @function share
 * @param {number} part - Part.
 * @param {number} whole - Whole.
 * @returns {string} Text.
 */
export function share(part: number, whole: number): string {
  return `${Math.round((part / whole) * 100)}%`;
}

/**
 * Renders the hit points of each target by level.
 *
 * @param {TreesHpChartProps} props - Rule, targets and labels.
 * @returns {React.ReactElement} Hit point chart.
 */
export const TreesHpChart = (props: TreesHpChartProps): React.ReactElement => {
  const levels = Array.from({ length: Number(props.levels) }, (_, i) => i + 1);
  return ladder({
    categories: levels.map(String),
    log: false,
    format: 'num0',
    yLabel: props.yLabel,
    xLabel: props.xLabel,
    ariaLabel: props.ariaLabel,
    lines: coloured(
      parseTargets(props.targets).map((t) => ({
        name: t.name,
        values: levels.map((l) => hitPoints(props.rule, t, l)),
      })),
    ),
  });
};

/**
 * Renders the casts it takes to drop the target, native casts against raised ones.
 *
 * @param {TreesKillChartProps} props - Rule, target, step lines and labels.
 * @returns {React.ReactElement} Casts-to-kill chart.
 */
export const TreesKillChart = (
  props: TreesKillChartProps,
): React.ReactElement => {
  const rows = tierHp(props);
  const { fit, native } = fitByLevel(Number(props.top), Number(props.pace));
  const perCast = Number(props.perCast);
  const [fitName, medianName] = props.names.split(';');
  return ladder({
    categories: rows.map((r) => String(r.tier)),
    log: true,
    format: 'num0',
    yLabel: props.yLabel,
    xLabel: props.xLabel,
    ariaLabel: props.ariaLabel,
    lines: coloured([
      { name: fitName, values: rows.map((r) => r.hp / fit[r.tier]) },
      {
        name: medianName,
        dashed: true,
        values: rows.map((r) => r.hp / native[r.tier]),
      },
      ...numbers(props.adds).map((step) => ({
        name: `+${step} a level`,
        values: rows.map((r) => r.hp / addedCast(perCast, step, r.tier)),
      })),
    ]),
  });
};

/**
 * Renders native and raised casts against the hit points of the target at each spell level.
 *
 * @param {TreesKillTableProps} props - Rule, target and the rote as written.
 * @returns {React.ReactElement} Casts-to-kill table.
 */
export const TreesKillTable = (
  props: TreesKillTableProps,
): React.ReactElement => {
  const { fit } = fitByLevel(Number(props.top), Number(props.pace));
  const perCast = Number(props.perCast);
  const step = Number(props.step);
  const rote = {
    level: 1,
    casts: Number(props.casts),
    perCast,
    step: perCast * step,
  };
  const flat = { loss: 'flat', stepOn: 'cast', add: 1 } as const;
  return (
    <Table>
      {numHeads([
        'Spell level',
        'First held at',
        'Target hit points',
        'Native cast',
        'Native casts to kill',
        'Raised cast as written',
        'Raised casts to kill',
        'Casts kept',
        'Whole rote, share of hit points',
        'Step for a one-cast kill',
      ])}
      <tbody>
        {tierHp(props).map((r) => {
          const cast = addedCast(perCast, step, r.tier);
          return (
            <tr key={r.tier}>
              <td className={NUM_CELL}>{r.tier}</td>
              {numCells([
                r.level,
                num(r.hp),
                num(fit[r.tier]),
                num(r.hp / fit[r.tier]),
                num(cast),
                num(r.hp / cast),
                raisedCasts(rote, r.tier, flat),
                share(raisedTotal(rote, r.tier, flat), r.hp),
                num(stepToKill(r.hp, perCast, r.tier - 1)),
              ])}
            </tr>
          );
        })}
      </tbody>
    </Table>
  );
};

/**
 * Renders one cast as a share of the target's hit points, stored level against caster level.
 *
 * @param {TreesGridTableProps} props - Rule, target and both growth knobs.
 * @returns {React.ReactElement} Two-axis table.
 */
export const TreesGridTable = (
  props: TreesGridTableProps,
): React.ReactElement => {
  const rows = tierHp(props);
  const cast = {
    perCast: Number(props.perCast),
    storeStep: Number(props.storeStep),
    levelSteps: numbers(props.levelSteps),
    levelGain: Number(props.levelGain),
  };
  return (
    <Table>
      {numHeads(['Stored at', ...rows.map((r) => `Caster level ${r.level}`)])}
      <tbody>
        {rows.map((stored) => (
          <tr key={stored.tier}>
            <td className={NUM_CELL}>{stored.tier}</td>
            {numCells(
              rows.map((at) =>
                stored.tier > at.tier
                  ? ''
                  : share(gridDamage(cast, stored.tier, at.level), at.hp),
              ),
            )}
          </tr>
        ))}
      </tbody>
    </Table>
  );
};
