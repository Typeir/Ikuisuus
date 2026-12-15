/**
 * @fileoverview Views of the spell review's number moves and of each cast ratio in the review's scale.
 *
 * @module modules/labs-trees/presentation/components/turns/TreesMoveViews
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-14
 */

import { Table } from '@/modules/labs/presentation/stopgaps/Table';
import { tierLevel } from '../../../domain/spells/health';
import { landing } from '../../../domain/turns/anchor';
import {
  average,
  nearest,
  parsePool,
  poolText,
} from '../../../domain/turns/dice';
import {
  meanAt,
  MOVES,
  plainScore,
  scored,
  TIER_MEDIANS,
  type Move,
} from '../../../domain/turns/moves';
import { peerHp } from '../../../domain/turns/turn';
import { num, numbers, numCells, numHeads } from '../spells/TreesCastingTables';
import { referenceAt } from './TreesAnchorViews';
import { share, type FightProps } from './TreesTurnViews';

/**
 * One damage expression of a move, measured both ways.
 *
 * @interface MoveFigure
 * @property {string} dice - Damage expression.
 * @property {number} assaults - Reference Assaults its expected damage is worth on one target.
 * @property {number} score - Score against the tier median of the review.
 */
export interface MoveFigure {
  dice: string;
  assaults: number;
  score: number;
}

/**
 * Measures one damage expression of a move.
 *
 * @function moveFigure
 * @param {Move} m - Move.
 * @param {string} dice - Damage expression.
 * @param {FightProps} props - Conditions.
 * @returns {MoveFigure} Assaults on one target and the score.
 */
export function moveFigure(
  m: Move,
  dice: string,
  props: FightProps,
): MoveFigure {
  const p = Number(props.p);
  const mean = average(parsePool(dice));
  return {
    dice,
    assaults: (mean * landing(p, true)) / referenceAt(props, m.read),
    score: scored(m, mean, peerHp(m.read), p),
  };
}

/**
 * Returns the ratio at which a move's spell reaches a score.
 *
 * @function ratioAt
 * @param {Move} m - Move.
 * @param {number} score - Score aimed at.
 * @param {FightProps} props - Conditions.
 * @returns {number} Reference Assaults on one target.
 */
export function ratioAt(m: Move, score: number, props: FightProps): number {
  const p = Number(props.p);
  const mean = meanAt(m, score, peerHp(m.read), p);
  return (mean * landing(p, true)) / referenceAt(props, m.read);
}

/**
 * Renders each move as written, as the review moved it and as the old curve cut it.
 *
 * @param {FightProps} props - Conditions.
 * @returns {React.ReactElement} Move table.
 */
export const TreesMoveAssaults = (props: FightProps): React.ReactElement => (
  <Table>
    {numHeads([
      'Spell',
      'Level read',
      'Targets',
      'Reference Assault',
      ...['Written', "Review's move", 'Old curve'].flatMap((h) => [
        h,
        'Assaults a target',
        'Score',
      ]),
    ])}
    <tbody>
      {MOVES.map((m) => (
        <tr key={m.name}>
          <td>{m.name}</td>
          {numCells([
            m.read,
            m.targets,
            num(referenceAt(props, m.read)),
            ...[m.now, m.move, m.cut]
              .map((dice) => moveFigure(m, dice, props))
              .flatMap((f) => [f.dice, share(f.assaults), share(f.score)]),
          ])}
        </tr>
      ))}
    </tbody>
  </Table>
);

/**
 * Renders the dice each ratio gives each moved spell, with the score they earn.
 *
 * @param {FightProps & {ratios: string, band: string}} props - Conditions, ratios and the two ends of the review's band.
 * @returns {React.ReactElement} Ratio table.
 */
export const TreesMoveRatios = (
  props: FightProps & { ratios: string; band: string },
): React.ReactElement => {
  const ratios = numbers(props.ratios);
  const band = numbers(props.band);
  const lands = landing(Number(props.p), true);
  return (
    <Table>
      {numHeads([
        'Spell',
        'Level read',
        ...ratios.flatMap((r) => [`Dice at r ${r}`, `Score at r ${r}`]),
        ...band.map((b) => `r at a score of ${b}`),
      ])}
      <tbody>
        {MOVES.map((m) => {
          const a = referenceAt(props, m.read);
          return (
            <tr key={m.name}>
              <td>{m.name}</td>
              {numCells([
                m.read,
                ...ratios.flatMap((r) => {
                  const dice = poolText(nearest((r * a) / lands, m.size, 0));
                  return [dice, share(moveFigure(m, dice, props).score)];
                }),
                ...band.map((b) => share(ratioAt(m, b, props))),
              ])}
            </tr>
          );
        })}
      </tbody>
    </Table>
  );
};

/**
 * Renders what a cast at each ratio is in each tier, in dice and in the review's score.
 *
 * @param {FightProps & {ratios: string, wide: string}} props - Conditions, ratios and the targets of an area cast.
 * @returns {React.ReactElement} Tier table, with a last row per tier for a cast of one peer.
 */
export const TreesMultipleTiers = (
  props: FightProps & { ratios: string; wide: string },
): React.ReactElement => {
  const lands = landing(Number(props.p), true);
  const wide = Number(props.wide);
  return (
    <Table>
      {numHeads([
        'Tier',
        'Level',
        'Peer',
        'Reference Assault',
        'r',
        'Expected on a target',
        'Share of a peer',
        'Written in d6',
        'Written in d8',
        'Score, one target',
        `Score, ${wide} targets`,
      ])}
      <tbody>
        {TIER_MEDIANS.flatMap((_, i) => {
          const level = tierLevel(i + 1, 3);
          const a = referenceAt(props, level);
          const peer = peerHp(level);
          return [...numbers(props.ratios), peer / a].map((r, at, all) => (
            <tr key={`${i}-${at}`}>
              {numCells([
                i + 1,
                level,
                peer,
                num(a),
                at === all.length - 1 ? `${share(r)}, one peer` : share(r),
                num(r * a),
                share((r * a) / peer),
                poolText(nearest((r * a) / lands, 6, 0)),
                poolText(nearest((r * a) / lands, 8, 0)),
                share(plainScore(r * a, 1, peer, i + 1)),
                share(plainScore(r * a, wide, peer, i + 1)),
              ])}
            </tr>
          ));
        })}
      </tbody>
    </Table>
  );
};
