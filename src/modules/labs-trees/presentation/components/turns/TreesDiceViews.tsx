/**
 * @fileoverview Views of dice expressions under damage reduction and of the dice converter.
 *
 * @module modules/labs-trees/presentation/components/turns/TreesDiceViews
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-14
 */

import { Table } from '@/modules/labs/presentation/stopgaps/Table';
import {
  average,
  fitted,
  maximum,
  parsePool,
  poolText,
  through,
  type DrRule,
} from '../../../domain/turns/dice';
import { parseBuild } from '../../../domain/turns/catalogue';
import { turnAt } from '../../../domain/turns/turn';
import { num, numbers, numCells, numHeads } from '../spells/TreesCastingTables';
import { share } from './TreesTurnViews';

/**
 * Readings of damage reduction with the name each view shows.
 *
 * @constant RULES
 * @type {ReadonlyArray<readonly [DrRule, string]>}
 */
export const RULES: ReadonlyArray<readonly [DrRule, string]> = [
  ['flat', 'pool'],
  ['steps', 'hit'],
];

/**
 * One target of the converter at one damage reduction.
 *
 * @interface ConvertRow
 * @property {number} target - Target damage after reduction.
 * @property {number} dr - Damage reduction.
 * @property {string[]} dice - Dice under each reading.
 * @property {boolean} differs - Whether the readings give different dice.
 */
export interface ConvertRow {
  target: number;
  dr: number;
  dice: string[];
  differs: boolean;
}

/**
 * Renders what expressions let through at each damage reduction under one reading.
 *
 * @param {{pools: string, dr: string, rule: DrRule, per?: string}} props - Expressions, reductions, reading and an optional scale.
 * @returns {React.ReactElement} Damage reduction table.
 */
export const TreesDrTable = (props: {
  pools: string;
  dr: string;
  rule: DrRule;
  per?: string;
}): React.ReactElement => {
  const drs = numbers(props.dr);
  return (
    <Table>
      {numHeads(['Expression', 'Average', ...drs.map((d) => `DR ${d}`)])}
      <tbody>
        {props.pools.split(';').map((text) => {
          const pool = parsePool(text);
          const mean = average(pool);
          return (
            <tr key={text}>
              {numCells([
                poolText(pool),
                num(mean),
                ...drs.map((d) => {
                  const got = through(pool, d, props.rule);
                  return props.per
                    ? Math.round((got / mean) * Number(props.per))
                    : num(got);
                }),
              ])}
            </tr>
          );
        })}
      </tbody>
    </Table>
  );
};

/**
 * Sizes dice for each target and damage reduction under every reading.
 *
 * @function convertRows
 * @param {{targets: string, size: string, flat: string, dr: string}} props - Targets, die size, flat and reductions.
 * @returns {ConvertRow[]} One row per target and reduction.
 */
export function convertRows(props: {
  targets: string;
  size: string;
  flat: string;
  dr: string;
}): ConvertRow[] {
  return numbers(props.targets).flatMap((target) =>
    numbers(props.dr).map((dr) => {
      const dice = RULES.map(([rule]) =>
        poolText(
          fitted(target, Number(props.size), Number(props.flat), dr, rule),
        ),
      );
      return { target, dr, dice, differs: new Set(dice).size > 1 };
    }),
  );
}

/**
 * Renders the dice that deliver each target through damage reduction.
 *
 * @param {{targets: string, size: string, flat: string, dr: string}} props - Targets, die size, flat and reductions.
 * @returns {React.ReactElement} Converter table.
 */
export const TreesDiceConvert = (props: {
  targets: string;
  size: string;
  flat: string;
  dr: string;
}): React.ReactElement => (
  <Table>
    {numHeads([
      'Target after DR',
      'DR',
      ...RULES.map(([, name]) => `Dice, ${name}`),
      'Readings differ',
    ])}
    <tbody>
      {convertRows(props).map((r) => (
        <tr key={`${r.target}-${r.dr}`}>
          {numCells([r.target, r.dr, ...r.dice, r.differs ? 'yes' : 'no'])}
        </tr>
      ))}
    </tbody>
  </Table>
);

/**
 * Renders the Fold maximum of dice expressions beside their average.
 *
 * @param {{pools: string}} props - Expressions joined by `;`.
 * @returns {React.ReactElement} Fold table.
 */
export const TreesFoldTable = (props: {
  pools: string;
}): React.ReactElement => (
  <Table>
    {numHeads(['Expression', 'Average', 'Fold maximum', 'Factor'])}
    <tbody>
      {props.pools.split(';').map((text) => {
        const pool = parsePool(text);
        return (
          <tr key={text}>
            {numCells([
              poolText(pool),
              num(average(pool)),
              maximum(pool),
              share(maximum(pool) / average(pool)),
            ])}
          </tr>
        );
      })}
    </tbody>
  </Table>
);

/**
 * Renders the swings a point of damage reduction takes off the turn of an attacker.
 *
 * @param {{build: string, levels: string, p: string, dr: string}} props - Attacker, levels, chance to hit and reductions.
 * @returns {React.ReactElement} Brace table.
 */
export const TreesBraceTable = (props: {
  build: string;
  levels: string;
  p: string;
  dr: string;
}): React.ReactElement => {
  const b = parseBuild(props.build);
  const drs = numbers(props.dr);
  return (
    <Table>
      {numHeads([
        'Level',
        'Turn, expected',
        'One swing, expected',
        ...drs.map((d) => `Swings saved at DR ${d}`),
      ])}
      <tbody>
        {numbers(props.levels).map((level) => {
          const at = (dr: number): number =>
            turnAt(b, level, { p: Number(props.p), dr, rule: 'steps' }).turn;
          const open = turnAt(b, level, {
            p: Number(props.p),
            dr: 0,
            rule: 'steps',
          });
          const swing = open.turn / (open.swings + (b.minor === null ? 0 : 1));
          return (
            <tr key={level}>
              {numCells([
                level,
                num(open.turn),
                num(swing),
                ...drs.map((d) => share((open.turn - at(d)) / swing)),
              ])}
            </tr>
          );
        })}
      </tbody>
    </Table>
  );
};
