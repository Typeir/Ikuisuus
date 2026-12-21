/**
 * @fileoverview Views of prices in Ur and of worked spells scored from it.
 *
 * @module modules/labs-trees/presentation/components/turns/TreesUrViews
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-19
 */

import { Table } from '@/modules/labs/presentation/stopgaps/Table';
import { BUILDS, parseBuild } from '../../../domain/turns/catalogue';
import { UR_KNOBS, urPrices, urSpells } from '../../../domain/turns/ur';
import { urBands } from '../../../domain/turns/urFuzz';
import { num, numbers, numCells, numHeads } from '../spells/TreesCastingTables';
import { fightOf, share, type FightProps } from './TreesTurnViews';
import { UrFuzz } from './TreesUrFuzz';

/**
 * Renders plain bonuses priced in Ur by level.
 *
 * @param {FightProps & {build: string, levels: string}} props - Build, levels and conditions.
 * @returns {React.ReactElement} Price table.
 */
export const TreesUrTable = (
  props: FightProps & { build: string; levels: string },
): React.ReactElement => {
  const levels = numbers(props.levels);
  const rows = urPrices(parseBuild(props.build), levels, fightOf(props));
  return (
    <Table>
      {numHeads(['Worth', 'Unit', ...levels.map((l) => `Level ${l}`)])}
      <tbody>
        {rows.map((r) => (
          <tr key={r.name}>
            <td>{r.name}</td>
            <td>{r.approx ? 'AUr' : 'Ur'}</td>
            {numCells(r.at.map(num))}
          </tr>
        ))}
      </tbody>
    </Table>
  );
};

/**
 * Build whose turn a rider is priced against.
 *
 * @constant FLOOR
 * @type {string}
 */
const FLOOR = 'Two-hander|rank=3';

/**
 * Renders each worked spell from its Ur to its score.
 *
 * @param {FightProps} props - Conditions.
 * @returns {React.ReactElement} Worked spell table.
 */
export const TreesUrSpells = (props: FightProps): React.ReactElement => {
  const floor = parseBuild(FLOOR);
  const bands = urBands(floor, BUILDS, fightOf(props), UR_KNOBS);
  return (
    <Table>
      {numHeads([
        'Spell',
        'Level',
        'Dice',
        'Ur on a target',
        'Targets',
        'Factor of the targets',
        'Ur of the cast',
        'AUr of the rider',
        'Total',
        'Share that is AUr',
        'Raw output of the tier',
        'Score',
        'Score on Ur alone',
        'Failed save, share of a peer',
      ])}
      <tbody>
        {urSpells(floor, fightOf(props), UR_KNOBS).map((r, i) => (
          <tr key={r.name}>
            <td>{r.name}</td>
            {numCells([r.level])}
            <td>{r.pool}</td>
            {numCells([
              num(r.ur),
              r.targets,
              share(r.spread),
              num(r.cast),
              r.rider ? num(r.rider) : '',
              <UrFuzz
                key='total'
                value={num(r.cast + r.rider)}
                band={bands[i]}
              />,
              share(r.fuzz),
              num(r.yard),
              <UrFuzz key='score' value={share(r.whole)} band={bands[i]} />,
              share(r.score),
              share(r.fail),
            ])}
          </tr>
        ))}
      </tbody>
    </Table>
  );
};

/**
 * Renders what each worked spell gives back for the actions it costs.
 *
 * @param {FightProps} props - Conditions.
 * @returns {React.ReactElement} Return table.
 */
export const TreesUrReturns = (props: FightProps): React.ReactElement => (
  <Table>
    {numHeads([
      'Spell',
      'Level',
      'Actions it costs',
      'Ur given up',
      'Total of the cast',
      'Return',
    ])}
    <tbody>
      {urSpells(parseBuild(FLOOR), fightOf(props), UR_KNOBS).map((r) => (
        <tr key={r.name}>
          <td>{r.name}</td>
          {numCells([r.level])}
          <td>{r.cost}</td>
          {numCells([num(r.spent), num(r.cast + r.rider), share(r.back)])}
        </tr>
      ))}
    </tbody>
  </Table>
);
