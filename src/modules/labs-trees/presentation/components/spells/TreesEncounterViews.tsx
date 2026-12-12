/**
 * @fileoverview Fight and Recovery views of the labs hit point page, built on the encounter budget.
 *
 * @module modules/labs-trees/presentation/components/spells/TreesEncounterViews
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-11
 */

import { NUM_CELL, Table } from '@/modules/labs/presentation/stopgaps/Table';
import { xpFor } from '@/modules/library/domain/derive';
import { loadout } from '../../../domain/spells/celerity';
import {
  bodies,
  budgetLevel,
  fightBudget,
  parseMix,
  recoveryBodies,
  type Party,
} from '../../../domain/spells/encounter';
import {
  hitPoints,
  parseTargets,
  tierLevel,
  type HpRule,
} from '../../../domain/spells/health';
import { rotePrice } from '../../../domain/spells/raise';
import { coloured, ladder, type ChartLabels } from './TreesCastingCharts';
import { num, numbers, numCells, numHeads } from './TreesCastingTables';

/**
 * Props every encounter view shares.
 *
 * @property {HpRule} rule - Hit point rule.
 * @property {string} target - One monster in the `parseTargets` format.
 * @property {string} worth - Factor on the party level the budget is read at.
 * @property {string} size - Characters in the party.
 */
export interface EncounterProps {
  rule: HpRule;
  target: string;
  worth: string;
  size: string;
}

/**
 * Props of the fight table.
 *
 * @property {string} level - Party level.
 * @property {string} multiple - Multiple of the easy budget.
 * @property {string} lethalities - Lethalities to spend the fight on, joined by commas.
 */
export interface TreesFightTableProps extends EncounterProps {
  level: string;
  multiple: string;
  lethalities: string;
}

/**
 * Props of the Recovery views.
 *
 * @property {string} mix - Fights of a Recovery in the `parseMix` format.
 * @property {string} offsets - Lethality of the monsters relative to the party level, joined by commas.
 * @property {string} top - Highest spell level.
 * @property {string} pace - Levels per spell level.
 */
export interface RecoveryProps extends EncounterProps {
  mix: string;
  offsets: string;
  top: string;
  pace: string;
}

/**
 * Props of the Recovery table.
 *
 * @property {string} score - Casting score.
 * @property {string} add - Attunement a rote costs above its level.
 * @property {string} casts - Casts of a top-level rote.
 * @property {string} wide - Casts of a 1st-level rote.
 */
export interface TreesRecoveryTableProps extends RecoveryProps {
  score: string;
  add: string;
  casts: string;
  wide: string;
}

/**
 * One character's part of a Recovery spent on monsters of one Lethality.
 *
 * @interface RecoveryCell
 * @property {number} lethality - Lethality of the monsters.
 * @property {number} bodies - Monsters per character.
 * @property {number} hp - Hit points per character.
 */
export interface RecoveryCell {
  lethality: number;
  bodies: number;
  hp: number;
}

/**
 * Works out one character's part of a Recovery at each spell level and offset.
 *
 * @function recoveryRows
 * @param {RecoveryProps} props - Party, mix and offsets.
 * @returns {Array<{tier: number, level: number, cells: RecoveryCell[]}>} One row per spell level.
 */
export function recoveryRows(
  props: RecoveryProps,
): Array<{ tier: number; level: number; cells: RecoveryCell[] }> {
  const [target] = parseTargets(props.target);
  const mix = parseMix(props.mix);
  return Array.from({ length: Number(props.top) }, (_, i) => {
    const level = tierLevel(i + 1, Number(props.pace));
    const party: Party = {
      level,
      worth: Number(props.worth),
      size: Number(props.size),
    };
    return {
      tier: i + 1,
      level,
      cells: numbers(props.offsets).map((offset) => {
        const lethality = Math.max(1, level + offset);
        const each = recoveryBodies(mix, lethality, party) / party.size;
        return {
          lethality,
          bodies: each,
          hp: each * hitPoints(props.rule, target, lethality),
        };
      }),
    };
  });
}

/**
 * Names an offset from the party level.
 *
 * @function offsetName
 * @param {number} offset - Lethality relative to the party level.
 * @returns {string} Name.
 */
export function offsetName(offset: number): string {
  if (!offset) return 'at level';
  return offset > 0 ? `${offset} above` : `${-offset} below`;
}

/**
 * Renders what one fight's budget buys when it is spent on a single Lethality.
 *
 * @param {TreesFightTableProps} props - Party, difficulty and Lethalities.
 * @returns {React.ReactElement} Fight table.
 */
export const TreesFightTable = (
  props: TreesFightTableProps,
): React.ReactElement => {
  const [target] = parseTargets(props.target);
  const party: Party = {
    level: Number(props.level),
    worth: Number(props.worth),
    size: Number(props.size),
  };
  const budget = fightBudget(party, Number(props.multiple));
  return (
    <Table>
      {numHeads([
        'Lethality',
        'Experience each',
        'Counts double as a peer',
        'Monsters',
        'Hit points each',
        'Hit points in the fight',
        'Hit points per character',
      ])}
      <tbody>
        {numbers(props.lethalities).map((lethality) => {
          const n = bodies(budget, lethality, party);
          const hp = hitPoints(props.rule, target, lethality);
          return (
            <tr key={lethality}>
              <td className={NUM_CELL}>{lethality}</td>
              {numCells([
                Number(xpFor(lethality)),
                lethality >= budgetLevel(party) ? 'yes' : 'no',
                n,
                num(hp),
                num(n * hp),
                num((n * hp) / party.size),
              ])}
            </tr>
          );
        })}
      </tbody>
    </Table>
  );
};

/**
 * Renders the hit points one character faces in a Recovery, one line per offset.
 *
 * @param {RecoveryProps & ChartLabels} props - Party, mix, offsets and labels.
 * @returns {React.ReactElement} Recovery chart.
 */
export const TreesRecoveryChart = (
  props: RecoveryProps & ChartLabels,
): React.ReactElement => {
  const rows = recoveryRows(props);
  return ladder({
    categories: rows.map((r) => String(r.level)),
    log: true,
    format: 'num0',
    yLabel: props.yLabel,
    xLabel: props.xLabel,
    ariaLabel: props.ariaLabel,
    lines: coloured(
      numbers(props.offsets).map((offset, i) => ({
        name: offsetName(offset),
        values: rows.map((r) => r.cells[i].hp || null),
      })),
    ),
  });
};

/**
 * Renders the monsters and hit points one character faces in a Recovery beside the casts held.
 *
 * @param {TreesRecoveryTableProps} props - Party, mix, offsets and caster.
 * @returns {React.ReactElement} Recovery table.
 */
export const TreesRecoveryTable = (
  props: TreesRecoveryTableProps,
): React.ReactElement => {
  const offsets = numbers(props.offsets);
  const held = (level: number, tier: number, casts: string): number =>
    loadout(
      level + Number(props.score),
      rotePrice(tier, Number(props.add)),
      Number(casts),
    ).casts;
  return (
    <Table>
      {numHeads([
        'Level',
        'Top casts held',
        '1st-level casts held',
        ...offsets.flatMap((o) => [
          `Monsters a character, ${offsetName(o)}`,
          `Hit points a character, ${offsetName(o)}`,
        ]),
      ])}
      <tbody>
        {recoveryRows(props).map((r) => (
          <tr key={r.tier}>
            <td className={NUM_CELL}>{r.level}</td>
            {numCells([
              held(r.level, r.tier, props.casts),
              held(r.level, 1, props.wide),
              ...r.cells.flatMap((c) => [num(c.bodies), num(c.hp)]),
            ])}
          </tr>
        ))}
      </tbody>
    </Table>
  );
};
