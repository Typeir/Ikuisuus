/**
 * @fileoverview Views of the damage one turn of a build deals against a peer.
 *
 * @module modules/labs-trees/presentation/components/turns/TreesTurnViews
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-14
 */

import { Table } from '@/modules/labs/presentation/stopgaps/Table';
import { buildHp, QUALITIES, quality } from '../../../domain/turns/build';
import { parseBuild, parseBuilds } from '../../../domain/turns/catalogue';
import { poolText, type DrRule } from '../../../domain/turns/dice';
import {
  peerHp,
  turnAt,
  type Fight,
  type Turn,
} from '../../../domain/turns/turn';
import type { Build } from '../../../domain/turns/build';
import {
  coloured,
  ladder,
  type ChartLabels,
} from '../spells/TreesCastingCharts';
import { num, numbers, numCells, numHeads } from '../spells/TreesCastingTables';

/**
 * Figure a turn view shows.
 *
 * @typedef {'turn' | 'action' | 'rounds' | 'damage' | 'self'} TurnShow
 */
export type TurnShow = 'turn' | 'action' | 'rounds' | 'damage' | 'self';

/**
 * Conditions of a turn view.
 *
 * @property {string} p - Chance to hit.
 * @property {string} [dr] - Damage reduction of the target.
 * @property {DrRule} [rule] - Reading of damage reduction.
 */
export interface FightProps {
  p: string;
  dr?: string;
  rule?: DrRule;
}

/**
 * Props of the turn views.
 *
 * @property {string} builds - Build specs joined by `;`.
 * @property {string} levels - Levels joined by commas.
 * @property {TurnShow} show - Figure shown.
 * @property {string} [against] - Build whose hit points the `self` figure divides by.
 */
export interface TurnProps extends FightProps {
  builds: string;
  levels: string;
  show: TurnShow;
  against?: string;
}

/**
 * Returns the conditions of a view.
 *
 * @function fightOf
 * @param {FightProps} props - Chance to hit and damage reduction.
 * @returns {Fight} Conditions.
 */
export function fightOf(props: FightProps): Fight {
  return {
    p: Number(props.p),
    dr: Number(props.dr ?? 0),
    rule: props.rule ?? 'steps',
  };
}

/**
 * Formats a share to two decimals.
 *
 * @function share
 * @param {number} n - Number.
 * @returns {string} Text.
 */
export function share(n: number): string {
  return n.toFixed(2);
}

/**
 * Returns one figure of a build at a level.
 *
 * @function turnFigure
 * @param {Build} b - Build.
 * @param {number} level - Level.
 * @param {Fight} f - Conditions.
 * @param {TurnShow} show - Figure.
 * @param {Build} [target] - Build hit, the build itself when left out.
 * @returns {number} Figure.
 */
export function turnFigure(
  b: Build,
  level: number,
  f: Fight,
  show: TurnShow,
  target?: Build,
): number {
  const t = turnAt(b, level, f);
  const peer = peerHp(level);
  const figures: Record<TurnShow, number> = {
    turn: t.turn / peer,
    action: t.assault / peer,
    rounds: peer / t.turn,
    damage: t.turn,
    self: t.turn / buildHp(target ?? b, level),
  };
  return figures[show];
}

/**
 * Renders one figure of each build at each level.
 *
 * @param {TurnProps} props - Builds, levels, conditions and figure.
 * @returns {React.ReactElement} Turn table.
 */
export const TreesTurnTable = (props: TurnProps): React.ReactElement => {
  const builds = parseBuilds(props.builds);
  const f = fightOf(props);
  const text = props.show === 'damage' ? num : share;
  const target = props.against ? parseBuild(props.against) : undefined;
  return (
    <Table>
      {numHeads(['Level', 'Peer', ...builds.map((b) => b.name)])}
      <tbody>
        {numbers(props.levels).map((level) => (
          <tr key={level}>
            {numCells([
              level,
              peerHp(level),
              ...builds.map((b) =>
                text(turnFigure(b, level, f, props.show, target)),
              ),
            ])}
          </tr>
        ))}
      </tbody>
    </Table>
  );
};

/**
 * Renders one figure of each build by level as lines.
 *
 * @param {TurnProps & ChartLabels} props - Builds, levels, conditions, figure and labels.
 * @returns {React.ReactElement} Turn chart.
 */
export const TreesTurnChart = (
  props: TurnProps & ChartLabels,
): React.ReactElement => {
  const f = fightOf(props);
  const levels = numbers(props.levels);
  const target = props.against ? parseBuild(props.against) : undefined;
  return ladder({
    categories: levels.map(String),
    log: false,
    format: 'num2',
    yLabel: props.yLabel,
    xLabel: props.xLabel,
    ariaLabel: props.ariaLabel,
    lines: coloured(
      parseBuilds(props.builds).map((b) => ({
        name: b.name,
        values: levels.map((level) =>
          turnFigure(b, level, f, props.show, target),
        ),
      })),
    ),
  });
};

/**
 * Returns the cells of one level of the steps table.
 *
 * @function stepCells
 * @param {Turn} t - Turn.
 * @returns {Array<string | number>} Cells.
 */
export function stepCells(t: Turn): Array<string | number> {
  const peer = peerHp(t.level);
  return [
    t.level,
    QUALITIES[quality(t.level)],
    poolText({ dice: [t.dice], flat: 0 }),
    t.swings,
    t.flats,
    t.mod,
    t.flat,
    num(t.rawAssault),
    num(t.assault),
    num(t.turn),
    share(t.assault / peer),
    share(t.turn / peer),
    share(peer / t.turn),
  ];
}

/**
 * Renders how the turn of one build is made at each level.
 *
 * @param {FightProps & {build: string, levels: string}} props - Build, levels and conditions.
 * @returns {React.ReactElement} Steps table.
 */
export const TreesTurnSteps = (
  props: FightProps & { build: string; levels: string },
): React.ReactElement => {
  const b = parseBuild(props.build);
  const f = fightOf(props);
  return (
    <Table>
      {numHeads([
        'Level',
        'Quality held',
        'Swing dice',
        'Assault swings',
        'Heavy swings',
        'Stat modifier',
        'Flat of a heavy swing',
        'Assault, every swing hits',
        'Assault, expected',
        'Turn, expected',
        'K of an action',
        'K of a turn',
        'Rounds to drop a peer',
      ])}
      <tbody>
        {numbers(props.levels).map((level) => (
          <tr key={level}>{numCells(stepCells(turnAt(b, level, f)))}</tr>
        ))}
      </tbody>
    </Table>
  );
};

/**
 * Renders one figure of one build inside a sentence.
 *
 * @param {FightProps & {build: string, level: string, show: TurnShow}} props - Build, level, conditions and figure.
 * @returns {React.ReactElement} Figure.
 */
export const TreesTurnFigure = (
  props: FightProps & { build: string; level: string; show: TurnShow },
): React.ReactElement => {
  const value = turnFigure(
    parseBuild(props.build),
    Number(props.level),
    fightOf(props),
    props.show,
  );
  return <>{props.show === 'damage' ? num(value) : share(value)}</>;
};
