/**
 * @fileoverview Views of what one cast must do when a Recovery is spent on one kind of monster.
 *
 * @module modules/labs-trees/presentation/components/spells/TreesEdgeViews
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-11
 */

import { NUM_CELL, Table } from '@/modules/labs/presentation/stopgaps/Table';
import { loadout } from '../../../domain/spells/celerity';
import { rotePrice } from '../../../domain/spells/raise';
import { coloured, ladder, type ChartLabels } from './TreesCastingCharts';
import { num, numCells, numHeads } from './TreesCastingTables';
import { recoveryRows, type EncounterProps } from './TreesEncounterViews';

/**
 * Props of the edge views.
 *
 * @property {string} mix - Fights of a Recovery in the `parseMix` format.
 * @property {string} offset - Lethality of the monsters relative to the party level.
 * @property {string} top - Highest spell level.
 * @property {string} pace - Levels per spell level.
 * @property {string} score - Casting score.
 * @property {string} add - Attunement a rote costs above its level.
 * @property {string} rote - Spell level of the rote, or `top` for the highest held.
 * @property {string} casts - Casts of the rote today.
 * @property {string} fewer - Casts of the rote after a cut.
 */
export interface EdgeProps extends EncounterProps {
  mix: string;
  offset: string;
  top: string;
  pace: string;
  score: string;
  add: string;
  rote: string;
  casts: string;
  fewer: string;
}

/**
 * What one cast must do at one count of casts a rote.
 *
 * @interface EdgeSide
 * @property {number} held - Casts held when the whole attunement goes to the rote.
 * @property {number} bodies - Monsters one cast must drop.
 * @property {number} hp - Hit points one cast must remove.
 */
export interface EdgeSide {
  held: number;
  bodies: number;
  hp: number;
}

/**
 * One level of an edge.
 *
 * @interface EdgeRow
 * @property {number} level - Party level.
 * @property {number} lethality - Lethality of the monsters.
 * @property {number} bodies - Monsters one character faces in the Recovery.
 * @property {number} hp - Hit points one character faces in the Recovery.
 * @property {number} each - Hit points of one monster.
 * @property {EdgeSide} today - Demand at the casts a rote holds today.
 * @property {EdgeSide} cut - Demand at the cut count.
 */
export interface EdgeRow {
  level: number;
  lethality: number;
  bodies: number;
  hp: number;
  each: number;
  today: EdgeSide;
  cut: EdgeSide;
}

/**
 * Works out what one cast must do at each spell level.
 *
 * @function edgeRows
 * @param {EdgeProps} props - Party, mix, offset and rote.
 * @returns {EdgeRow[]} One row per spell level.
 */
export function edgeRows(props: EdgeProps): EdgeRow[] {
  return recoveryRows({ ...props, offsets: props.offset }).map((r) => {
    const [cell] = r.cells;
    const tier = props.rote === 'top' ? r.tier : Number(props.rote);
    const side = (casts: string): EdgeSide => {
      const held = loadout(
        r.level + Number(props.score),
        rotePrice(tier, Number(props.add)),
        Number(casts),
      ).casts;
      return { held, bodies: cell.bodies / held, hp: cell.hp / held };
    };
    return {
      level: r.level,
      lethality: cell.lethality,
      bodies: cell.bodies,
      hp: cell.hp,
      each: cell.hp / cell.bodies,
      today: side(props.casts),
      cut: side(props.fewer),
    };
  });
}

/**
 * Renders the hit points one cast must remove beside the hit points of one monster.
 *
 * @param {EdgeProps & ChartLabels} props - Party, mix, offset, rote and labels.
 * @returns {React.ReactElement} Edge chart.
 */
export const TreesEdgeChart = (
  props: EdgeProps & ChartLabels,
): React.ReactElement => {
  const rows = edgeRows(props);
  return ladder({
    categories: rows.map((r) => String(r.level)),
    log: true,
    format: 'num0',
    yLabel: props.yLabel,
    xLabel: props.xLabel,
    ariaLabel: props.ariaLabel,
    lines: coloured([
      { name: 'one monster', values: rows.map((r) => r.each) },
      {
        name: `a cast must remove, ${props.casts} a rote`,
        values: rows.map((r) => r.today.hp),
      },
      {
        name: `a cast must remove, ${props.fewer} a rote`,
        values: rows.map((r) => r.cut.hp),
      },
    ]),
  });
};

/**
 * Renders what one cast must do at today's casts a rote and at the cut count.
 *
 * @param {EdgeProps} props - Party, mix, offset and rote.
 * @returns {React.ReactElement} Edge table.
 */
export const TreesEdgeTable = (props: EdgeProps): React.ReactElement => {
  const sides = [props.casts, props.fewer].flatMap((casts) => [
    `Casts held, ${casts} a rote`,
    `Monsters a cast, ${casts} a rote`,
    `Hit points a cast, ${casts} a rote`,
  ]);
  return (
    <Table>
      {numHeads([
        'Level',
        'Lethality',
        'Monsters a character',
        'Hit points a character',
        'Hit points each',
        ...sides,
      ])}
      <tbody>
        {edgeRows(props).map((r) => (
          <tr key={r.level}>
            <td className={NUM_CELL}>{r.level}</td>
            {numCells([
              r.lethality,
              num(r.bodies),
              num(r.hp),
              num(r.each),
              ...[r.today, r.cut].flatMap((s) => [
                s.held,
                num(s.bodies),
                num(s.hp),
              ]),
            ])}
          </tr>
        ))}
      </tbody>
    </Table>
  );
};
