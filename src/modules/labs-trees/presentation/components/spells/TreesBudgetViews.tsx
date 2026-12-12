/**
 * @fileoverview Three ways of sizing a top cast against hit points, for the labs hit point page.
 *
 * @module modules/labs-trees/presentation/components/spells/TreesBudgetViews
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-11
 */

import { NUM_CELL, Table } from '@/modules/labs/presentation/stopgaps/Table';
import { loadout } from '../../../domain/spells/celerity';
import {
  recoveryShare,
  shareCast,
  weightCast,
} from '../../../domain/spells/health';
import { rotePrice } from '../../../domain/spells/raise';
import { coloured, ladder, type ChartLabels } from './TreesCastingCharts';
import { num, numCells } from './TreesCastingTables';
import { share, tierHp, type AgainstProps } from './TreesHealthCharts';
import { fitByLevel } from './TreesScalingCharts';

/**
 * Props of the budget views.
 *
 * @property {string} score - Casting score.
 * @property {string} add - Attunement a rote costs above its level.
 * @property {string} kill - Casts that drop the target when a cast is sized by weight.
 * @property {string} share - Share of a Recovery the top casts cover when sized by share.
 * @property {string} fights - Targets a caster owes in a Recovery.
 * @property {string} casts - Casts of a top-level rote.
 * @property {string} fewer - Casts of a top-level rote in the third sizing.
 */
export interface BudgetProps extends AgainstProps {
  score: string;
  add: string;
  kill: string;
  share: string;
  fights: string;
  casts: string;
  fewer: string;
}

/**
 * Props of the budget chart.
 *
 * @property {string} names - Names of the weight, share and fit lines, joined by `;`.
 */
export interface TreesBudgetChartProps extends ChartLabels, BudgetProps {
  names: string;
}

/**
 * Top cast of one spell level under each sizing.
 *
 * @interface BudgetRow
 * @property {number} tier - Spell level.
 * @property {number} level - First level it is held at.
 * @property {number} hp - Hit points of the target.
 * @property {number} held - Top casts held.
 * @property {number} heldFewer - Top casts held with fewer casts a rote.
 * @property {number} weight - Cast sized by casts to kill.
 * @property {number} byShare - Cast sized by share of a Recovery.
 */
export interface BudgetRow {
  tier: number;
  level: number;
  hp: number;
  held: number;
  heldFewer: number;
  weight: number;
  byShare: number;
}

/**
 * Sizes the top cast of each spell level.
 *
 * @function budgetRows
 * @param {BudgetProps} props - Target, caster and sizing knobs.
 * @returns {BudgetRow[]} One row per spell level.
 */
export function budgetRows(props: BudgetProps): BudgetRow[] {
  return tierHp(props).map((r) => {
    const held = (casts: string): number =>
      loadout(
        r.level + Number(props.score),
        rotePrice(r.tier, Number(props.add)),
        Number(casts),
      ).casts;
    return {
      ...r,
      held: held(props.casts),
      heldFewer: held(props.fewer),
      weight: weightCast(r.hp, Number(props.kill)),
      byShare: shareCast(
        r.hp,
        Number(props.share),
        Number(props.fights),
        held(props.casts),
      ),
    };
  });
}

/**
 * Renders the damage of a top cast under each sizing against the damage fit.
 *
 * @param {TreesBudgetChartProps} props - Sizing knobs and labels.
 * @returns {React.ReactElement} Budget chart.
 */
export const TreesBudgetChart = (
  props: TreesBudgetChartProps,
): React.ReactElement => {
  const rows = budgetRows(props);
  const { fit } = fitByLevel(Number(props.top), Number(props.pace));
  const [weight, byShare, fitName] = props.names.split(';');
  return ladder({
    categories: rows.map((r) => String(r.tier)),
    log: true,
    format: 'num0',
    yLabel: props.yLabel,
    xLabel: props.xLabel,
    ariaLabel: props.ariaLabel,
    lines: coloured([
      { name: weight, values: rows.map((r) => r.weight) },
      { name: byShare, values: rows.map((r) => r.byShare) },
      { name: fitName, dashed: true, values: rows.map((r) => fit[r.tier]) },
    ]),
  });
};

/**
 * Renders casts to kill and the share of a Recovery under each sizing.
 *
 * @param {BudgetProps} props - Target, caster and sizing knobs.
 * @returns {React.ReactElement} Budget table.
 */
export const TreesBudgetTable = (props: BudgetProps): React.ReactElement => {
  const fights = Number(props.fights);
  const { fit } = fitByLevel(Number(props.top), Number(props.pace));
  const group = (cast: number, held: number, hp: number): string[] => [
    num(cast),
    num(hp / cast),
    share(recoveryShare(cast, held, hp, fights), 1),
  ];
  const sub = ['cast', 'casts to kill', 'share of a Recovery'];
  return (
    <Table>
      <thead>
        <tr>
          {['Spell level', 'First held at', 'Target hit points'].map((h, i) => (
            <th key={i} rowSpan={2} className={NUM_CELL}>
              {h}
            </th>
          ))}
          <th colSpan={4}>By casts to kill</th>
          <th colSpan={3}>By share of a Recovery</th>
          <th colSpan={4}>By casts to kill, fewer casts</th>
          <th rowSpan={2} className={NUM_CELL}>
            Cast of the fit
          </th>
        </tr>
        <tr>
          {['top casts held', ...sub, ...sub, 'top casts held', ...sub].map(
            (h, i) => (
              <th key={i} className={NUM_CELL}>
                {h}
              </th>
            ),
          )}
        </tr>
      </thead>
      <tbody>
        {budgetRows(props).map((r) => (
          <tr key={r.tier}>
            <td className={NUM_CELL}>{r.tier}</td>
            {numCells([
              r.level,
              num(r.hp),
              r.held,
              ...group(r.weight, r.held, r.hp),
              ...group(r.byShare, r.held, r.hp),
              r.heldFewer,
              ...group(r.weight, r.heldFewer, r.hp),
              num(fit[r.tier]),
            ])}
          </tr>
        ))}
      </tbody>
    </Table>
  );
};
