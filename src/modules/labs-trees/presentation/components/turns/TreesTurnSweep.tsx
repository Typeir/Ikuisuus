/**
 * @fileoverview Views of the build space sweep, of hit points and of the old curve.
 *
 * @module modules/labs-trees/presentation/components/turns/TreesTurnSweep
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-14
 */

import { Table } from '@/modules/labs/presentation/stopgaps/Table';
import { fiveAttack, fiveHp, oldK } from '../../../domain/turns/anchor';
import { buildHp } from '../../../domain/turns/build';
import {
  buildSpace,
  parseBuild,
  parseBuilds,
  roundsSweep,
  type RoundsRow,
} from '../../../domain/turns/catalogue';
import { peerHp, turnAt } from '../../../domain/turns/turn';
import {
  coloured,
  ladder,
  type ChartLabels,
} from '../spells/TreesCastingCharts';
import { num, numbers, numCells, numHeads } from '../spells/TreesCastingTables';
import { fightOf, share, type FightProps } from './TreesTurnViews';

/**
 * Props of the sweep views.
 *
 * @property {string} levels - Levels joined by commas.
 * @property {string} band - Fewest and most rounds that count as inside.
 */
export interface SweepProps extends FightProps {
  levels: string;
  band: string;
}

/**
 * One level of the old curve beside the Assault.
 *
 * @interface CurveRow
 * @property {number} level - Level.
 * @property {number} assault - Raw Assault of the build.
 * @property {number} five - Raw 5e Attack action.
 * @property {number} swing - Assault over the 5e Attack action.
 * @property {number} hp - New hit points over 5e hit points.
 * @property {number} k - Old curve.
 */
export interface CurveRow {
  level: number;
  assault: number;
  five: number;
  swing: number;
  hp: number;
  k: number;
}

/**
 * Sweeps the build space under the props of a view.
 *
 * @function sweepRows
 * @param {SweepProps} props - Levels, band and conditions.
 * @returns {RoundsRow[]} One row per level.
 */
export function sweepRows(props: SweepProps): RoundsRow[] {
  const [low, high] = numbers(props.band);
  return roundsSweep(buildSpace(), numbers(props.levels), fightOf(props), [
    low,
    high,
  ]);
}

/**
 * Renders the rounds to drop a peer over the build space.
 *
 * @param {SweepProps} props - Levels, band and conditions.
 * @returns {React.ReactElement} Sweep table.
 */
export const TreesRoundsSweep = (props: SweepProps): React.ReactElement => (
  <Table>
    {numHeads([
      'Level',
      'Builds',
      'Fewest rounds',
      'Median rounds',
      'Most rounds',
      'Builds inside the band',
      'Fastest build',
      'Slowest build',
    ])}
    <tbody>
      {sweepRows(props).map((r) => (
        <tr key={r.level}>
          {numCells([
            r.level,
            r.builds,
            share(r.low),
            share(r.mid),
            share(r.high),
            r.inside,
          ])}
          <td>{r.fastest}</td>
          <td>{r.slowest}</td>
        </tr>
      ))}
    </tbody>
  </Table>
);

/**
 * Renders the fewest, median and most rounds to drop a peer by level.
 *
 * @param {SweepProps & ChartLabels} props - Levels, band, conditions and labels.
 * @returns {React.ReactElement} Sweep chart.
 */
export const TreesRoundsChart = (
  props: SweepProps & ChartLabels,
): React.ReactElement => {
  const rows = sweepRows(props);
  const [low, high] = numbers(props.band);
  return ladder({
    categories: rows.map((r) => String(r.level)),
    log: false,
    format: 'num1',
    yLabel: props.yLabel,
    xLabel: props.xLabel,
    ariaLabel: props.ariaLabel,
    lines: coloured([
      { name: 'fewest rounds', values: rows.map((r) => r.low) },
      { name: 'median rounds', values: rows.map((r) => r.mid) },
      { name: 'most rounds', values: rows.map((r) => r.high) },
      { name: `band, ${low}`, values: rows.map(() => low) },
      { name: `band, ${high}`, values: rows.map(() => high) },
    ]),
  });
};

/**
 * Renders the hit points of builds beside a peer and a 5e character.
 *
 * @param {{builds: string, levels: string, five: string}} props - Builds, levels and the 5e hit die and modifier.
 * @returns {React.ReactElement} Hit point table.
 */
export const TreesHpTable = (props: {
  builds: string;
  levels: string;
  five: string;
}): React.ReactElement => {
  const builds = parseBuilds(props.builds);
  const [die, con] = numbers(props.five);
  return (
    <Table>
      {numHeads([
        'Level',
        'Peer',
        ...builds.map((b) => b.name),
        `5e, d${die}`,
        `${builds[0].name} over 5e`,
        'Old k',
      ])}
      <tbody>
        {numbers(props.levels).map((level) => (
          <tr key={level}>
            {numCells([
              level,
              peerHp(level),
              ...builds.map((b) => buildHp(b, level)),
              fiveHp(die, level, con),
              share(buildHp(builds[0], level) / fiveHp(die, level, con)),
              share(oldK(level)),
            ])}
          </tr>
        ))}
      </tbody>
    </Table>
  );
};

/**
 * Works out the old curve beside the Assault of one build.
 *
 * @function curveRows
 * @param {{build: string, levels: string, five: string}} props - Build, levels and the 5e hit die and modifier.
 * @returns {CurveRow[]} One row per level.
 */
export function curveRows(props: {
  build: string;
  levels: string;
  five: string;
}): CurveRow[] {
  const b = parseBuild(props.build);
  const [die, con] = numbers(props.five);
  return numbers(props.levels).map((level) => {
    const assault = turnAt(b, level, { p: 1, dr: 0, rule: 'steps' }).rawAssault;
    const five = fiveAttack(level, b.track === 'fighter');
    return {
      level,
      assault,
      five,
      swing: assault / five,
      hp: buildHp({ ...b, die }, level) / fiveHp(die, level, con),
      k: oldK(level),
    };
  });
}

/**
 * Renders how far the old curve leaves a spell behind a swing.
 *
 * @param {{build: string, levels: string, five: string}} props - Build, levels and the 5e hit die and modifier.
 * @returns {React.ReactElement} Curve table.
 */
export const TreesOldCurve = (props: {
  build: string;
  levels: string;
  five: string;
}): React.ReactElement => (
  <Table>
    {numHeads([
      'Level',
      'Assault, every swing hits',
      '5e Attack action',
      'Assault over 5e',
      'Hit points over 5e',
      'Old k',
      'Swings ahead of a spell cut by old k',
      'Swings ahead of a spell cut by the hit point ratio',
    ])}
    <tbody>
      {curveRows(props).map((r) => (
        <tr key={r.level}>
          {numCells([
            r.level,
            num(r.assault),
            r.five,
            share(r.swing),
            share(r.hp),
            share(r.k),
            share(r.swing / r.k),
            share(r.swing / r.hp),
          ])}
        </tr>
      ))}
    </tbody>
  </Table>
);
