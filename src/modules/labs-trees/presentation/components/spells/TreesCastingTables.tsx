/**
 * @fileoverview Raise, break-even and placement tables of the labs casting page.
 *
 * @module modules/labs-trees/presentation/components/spells/TreesCastingTables
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-11
 */

import { NUM_CELL, Table } from '@/modules/labs/presentation/stopgaps/Table';
import {
  castsPerTurn,
  parsePlacements,
  placementGrid,
} from '../../../domain/spells/celerity';
import {
  breakEvenGain,
  budgetCeiling,
  raisedCasts,
  raisedTotal,
  rotePrice,
  type CastLoss,
  type RaiseVariant,
  type Rote,
  type StepOn,
} from '../../../domain/spells/raise';

/**
 * Props of a raise table.
 *
 * @property {string} casts - Casts of the rote at its own level.
 * @property {string} perCast - Output of one cast.
 * @property {string} step - Output one Overcast step adds.
 * @property {string} each - Damage of one unit of output.
 * @property {CastLoss} loss - Cast loss.
 * @property {StepOn} stepOn - Target of an Overcast step.
 * @property {string} add - Attunement a rote costs above its level.
 * @property {string} last - Highest stored level.
 */
export interface TreesRaiseTableProps {
  casts: string;
  perCast: string;
  step: string;
  each: string;
  loss: CastLoss;
  stepOn: StepOn;
  add: string;
  last: string;
}

/**
 * Props of the break-even table.
 *
 * @property {string} casts - Cast counts joined by commas.
 * @property {string} steps - Levels raised joined by commas.
 */
export interface TreesBreakEvenTableProps {
  casts: string;
  steps: string;
}

/**
 * Props of the placement table.
 *
 * @property {string} placements - Placements in the `parsePlacements` format.
 * @property {string} perUse - Extra casts one use burns.
 * @property {string} levels - Last vocation level.
 */
export interface TreesPlacementTableProps {
  placements: string;
  perUse: string;
  levels: string;
}

/**
 * Formats a number to one decimal at most.
 *
 * @function num
 * @param {number} n - Number.
 * @returns {string} Text.
 */
export function num(n: number): string {
  return String(Math.round(n * 10) / 10);
}

/**
 * Parses numbers joined by commas.
 *
 * @function numbers
 * @param {string} text - Numbers.
 * @returns {number[]} Parsed numbers.
 */
export function numbers(text: string): number[] {
  return text.split(',').map(Number);
}

/**
 * Renders a row of numeric cells.
 *
 * @function numCells
 * @param {ReadonlyArray<React.ReactNode>} cells - Cell contents.
 * @returns {React.ReactElement[]} Cells.
 */
export function numCells(
  cells: ReadonlyArray<React.ReactNode>,
): React.ReactElement[] {
  return cells.map((c, i) => (
    <td key={i} className={NUM_CELL}>
      {c}
    </td>
  ));
}

/**
 * Renders a heading row of numeric columns.
 *
 * @function numHeads
 * @param {readonly string[]} heads - Headings.
 * @returns {React.ReactElement} Table head.
 */
export function numHeads(heads: readonly string[]): React.ReactElement {
  return (
    <thead>
      <tr>
        {heads.map((h, i) => (
          <th key={i} className={NUM_CELL}>
            {h}
          </th>
        ))}
      </tr>
    </thead>
  );
}

/**
 * Renders one rote stored at each level under one raise variant.
 *
 * @param {TreesRaiseTableProps} props - Rote and variant.
 * @returns {React.ReactElement} Raise table.
 */
export const TreesRaiseTable = (
  props: TreesRaiseTableProps,
): React.ReactElement => {
  const rote: Rote = {
    level: 1,
    casts: Number(props.casts),
    perCast: Number(props.perCast),
    step: Number(props.step),
  };
  const v: RaiseVariant = {
    loss: props.loss,
    stepOn: props.stepOn,
    add: Number(props.add),
  };
  const each = Number(props.each);
  return (
    <Table>
      {numHeads([
        'Stored at',
        'Attunement',
        'Casts',
        'Per cast',
        'Whole rote',
        'Damage',
        'Same attunement in base rotes',
      ])}
      <tbody>
        {Array.from({ length: Number(props.last) }, (_, i) => i + 1).map(
          (to) => {
            const total = raisedTotal(rote, to, v);
            const kept = raisedCasts(rote, to, v);
            return (
              <tr key={to}>
                {numCells([
                  to,
                  rotePrice(to, v.add),
                  kept,
                  num(total / kept),
                  num(total),
                  num(total * each),
                  num(budgetCeiling(rote, to, v.add)),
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
 * Renders the gain per cast a rote needs after losing one cast per level.
 *
 * @param {TreesBreakEvenTableProps} props - Cast counts and levels raised.
 * @returns {React.ReactElement} Break-even table.
 */
export const TreesBreakEvenTable = ({
  casts,
  steps,
}: TreesBreakEvenTableProps): React.ReactElement => (
  <Table>
    {numHeads(['Casts', ...numbers(steps).map((s) => `+${s}`)])}
    <tbody>
      {numbers(casts).map((c, i) => (
        <tr key={i}>
          {numCells([
            c,
            ...numbers(steps).map(
              (s) => `+${Math.round(breakEvenGain(c, s) * 100)}%`,
            ),
          ])}
        </tr>
      ))}
    </tbody>
  </Table>
);

/**
 * Renders the first level each placement reaches each count of casts a turn.
 *
 * @param {TreesPlacementTableProps} props - Placements and the casts one use burns.
 * @returns {React.ReactElement} Placement table.
 */
export const TreesPlacementTable = ({
  placements,
  perUse,
  levels,
}: TreesPlacementTableProps): React.ReactElement => {
  const n = Number(perUse);
  const last = Number(levels);
  const first = (
    p: ReturnType<typeof parsePlacements>[number],
    want: number,
  ): string => {
    for (let level = 1; level <= last; level++)
      if (castsPerTurn(p, level, n) >= want) return String(level);
    return 'never';
  };
  return (
    <Table>
      <thead>
        <tr>
          <th>Placement</th>
          <th>Celerity at</th>
          <th>Casting at</th>
          {[1 + n, 1 + 2 * n].map((k, i) => (
            <th key={i} className={NUM_CELL}>
              {k} casts from
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {parsePlacements(placements).map((p, i) => (
          <tr key={i}>
            <td>{p.name}</td>
            <td>{p.celerity.join(', ') || 'never'}</td>
            <td>{p.casting.join(', ') || 'never'}</td>
            {numCells([first(p, 1 + n), first(p, 1 + 2 * n)])}
          </tr>
        ))}
      </tbody>
    </Table>
  );
};

/**
 * Renders the count of every placement over the levels.
 *
 * @param {{levels: string}} props - Last vocation level.
 * @returns {React.ReactElement} Count text.
 */
export const TreesPlacementCount = ({
  levels,
}: {
  levels: string;
}): React.ReactElement => (
  <>{placementGrid(Number(levels)).placements.toLocaleString('en')}</>
);
