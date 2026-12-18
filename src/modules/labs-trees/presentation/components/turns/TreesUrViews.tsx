/**
 * @fileoverview Views of prices in Ur and of worked spells scored from it.
 *
 * @module modules/labs-trees/presentation/components/turns/TreesUrViews
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-18
 */

import { Table } from '@/modules/labs/presentation/stopgaps/Table';
import { parseBuild } from '../../../domain/turns/catalogue';
import {
  accuracyUr,
  UR_KNOBS,
  urPrices,
  urSpells,
} from '../../../domain/turns/ur';
import { num, numbers, numCells, numHeads } from '../spells/TreesCastingTables';
import { referenceAt } from './TreesAnchorViews';
import { fightOf, share, type FightProps } from './TreesTurnViews';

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
export const TreesUrSpells = (props: FightProps): React.ReactElement => (
  <Table>
    {numHeads([
      'Spell',
      'Level',
      'Dice',
      'Ur on a target',
      'Targets',
      'Factor of the targets',
      'Ur of the cast',
      'Raw output of the tier',
      'Score',
      'AUr of the rider',
      'Score with the rider',
      'Share that is AUr',
      'Score of the port',
    ])}
    <tbody>
      {urSpells(
        Number(props.p),
        (level) => referenceAt(props, level),
        (level) => accuracyUr(parseBuild(FLOOR), level, fightOf(props)),
        UR_KNOBS,
      ).map((r) => (
        <tr key={r.name}>
          <td>{r.name}</td>
          {numCells([r.level])}
          <td>{r.pool}</td>
          {numCells([
            num(r.ur),
            r.targets,
            share(r.spread),
            num(r.cast),
            num(r.yard),
            share(r.score),
            r.rider ? num(r.rider) : '',
            r.rider ? share(r.whole) : '',
            r.rider ? share(r.fuzz) : '',
            share(r.port),
          ])}
        </tr>
      ))}
    </tbody>
  </Table>
);
