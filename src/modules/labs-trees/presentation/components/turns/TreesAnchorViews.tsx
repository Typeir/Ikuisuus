/**
 * @fileoverview Views of spell damage anchored to the Assault of a reference build.
 *
 * @module modules/labs-trees/presentation/components/turns/TreesAnchorViews
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-14
 */

import { Table } from '@/modules/labs/presentation/stopgaps/Table';
import {
  formationDrops,
  landing,
  oldK,
  portLevel,
  reference,
  referenceBuilds,
  waste,
  WORKED,
  type Worked,
} from '../../../domain/turns/anchor';
import {
  average,
  nearest,
  parsePool,
  poolText,
} from '../../../domain/turns/dice';
import { tierLevel } from '../../../domain/spells/health';
import { parseBuild } from '../../../domain/turns/catalogue';
import { peerHp, turnAt } from '../../../domain/turns/turn';
import { num, numbers, numCells, numHeads } from '../spells/TreesCastingTables';
import { fightOf, share, type FightProps } from './TreesTurnViews';

/**
 * Props of the anchor views.
 *
 * @property {string} levels - Levels joined by commas.
 * @property {string} ratios - Ratios of a cast to the reference Assault.
 */
export interface AnchorProps extends FightProps {
  levels: string;
  ratios: string;
}

/**
 * One worked spell read at one level.
 *
 * @interface SpellRow
 * @property {string} name - Spell name.
 * @property {string} read - How the level was read.
 * @property {number} level - Level.
 * @property {number} written - Expected damage of the written dice.
 * @property {number} assault - Reference Assault.
 * @property {number} cut - Expected damage after the old curve.
 * @property {string} dice - Dice nearest to the anchored target.
 */
export interface SpellRow {
  name: string;
  read: string;
  level: number;
  written: number;
  assault: number;
  cut: number;
  dice: string;
}

/**
 * Returns the reference Assault at a level under the props of a view.
 *
 * @function referenceAt
 * @param {FightProps} props - Conditions.
 * @param {number} level - Level.
 * @returns {number} Median expected Assault of the reference builds.
 */
export function referenceAt(props: FightProps, level: number): number {
  return reference(referenceBuilds(), level, fightOf(props));
}

/**
 * Renders the anchored cast at each ratio beside the peer.
 *
 * @param {AnchorProps} props - Levels, ratios and conditions.
 * @returns {React.ReactElement} Anchor table.
 */
export const TreesAnchorTable = (props: AnchorProps): React.ReactElement => {
  const ratios = numbers(props.ratios);
  return (
    <Table>
      {numHeads([
        'Level',
        'Peer',
        'Reference Assault',
        ...ratios.flatMap((r) => [`Cast at r ${r}`, `Share of a peer, r ${r}`]),
        'r of one peer',
      ])}
      <tbody>
        {numbers(props.levels).map((level) => {
          const a = referenceAt(props, level);
          const peer = peerHp(level);
          return (
            <tr key={level}>
              {numCells([
                level,
                peer,
                num(a),
                ...ratios.flatMap((r) => [num(r * a), share((r * a) / peer)]),
                share(peer / a),
              ])}
            </tr>
          );
        })}
      </tbody>
    </Table>
  );
};

/**
 * Renders the expected Assault of each reference build and their median.
 *
 * @param {FightProps & {levels: string}} props - Levels and conditions.
 * @returns {React.ReactElement} Reference table.
 */
export const TreesAnchorRefs = (
  props: FightProps & { levels: string },
): React.ReactElement => {
  const builds = referenceBuilds();
  const f = fightOf(props);
  return (
    <Table>
      {numHeads(['Level', ...builds.map((b) => b.name), 'Median'])}
      <tbody>
        {numbers(props.levels).map((level) => (
          <tr key={level}>
            {numCells([
              level,
              ...builds.map((b) => num(turnAt(b, level, f).assault)),
              num(reference(builds, level, f)),
            ])}
          </tr>
        ))}
      </tbody>
    </Table>
  );
};

/**
 * Works out each worked spell at the level the port read and at its tier level.
 *
 * @function spellRows
 * @param {FightProps & {ratio: string}} props - Conditions and the ratio of the anchored cast.
 * @returns {SpellRow[]} Two rows per spell.
 */
export function spellRows(props: FightProps & { ratio: string }): SpellRow[] {
  const lands = landing(Number(props.p), true);
  const row = (w: Worked, read: string, level: number): SpellRow => {
    const assault = referenceAt(props, level);
    const mean = average(parsePool(w.pool));
    const target = (Number(props.ratio) * assault) / lands;
    return {
      name: w.name,
      read,
      level,
      written: mean * lands,
      assault,
      cut: mean * oldK(portLevel(w.rank)) * lands,
      dice: poolText(nearest(target, w.size, 0)),
    };
  };
  return WORKED.flatMap((w) => [
    row(w, 'port', portLevel(w.rank)),
    row(w, 'tier', tierLevel(w.rank, 3)),
  ]);
}

/**
 * Renders the worked spells as written, cut by the old curve and anchored.
 *
 * @param {FightProps & {ratio: string}} props - Conditions and the ratio of the anchored cast.
 * @returns {React.ReactElement} Worked spell table.
 */
export const TreesAnchorSpells = (
  props: FightProps & { ratio: string },
): React.ReactElement => (
  <Table>
    {numHeads([
      'Spell',
      'Level read',
      'Level',
      'Written, expected',
      'Reference Assault',
      'Assaults a target, written',
      'Cut by old k, expected',
      'Assaults a target, cut',
      `Dice at r ${props.ratio}`,
    ])}
    <tbody>
      {spellRows(props).map((r) => (
        <tr key={`${r.name}-${r.read}`}>
          <td>{r.name}</td>
          <td>{r.read}</td>
          {numCells([
            r.level,
            num(r.written),
            num(r.assault),
            share(r.written / r.assault),
            num(r.cut),
            share(r.cut / r.assault),
            r.dice,
          ])}
        </tr>
      ))}
    </tbody>
  </Table>
);

/**
 * Renders what an anchored area cast wastes and what it does to a Formation of fodder.
 *
 * @param {AnchorProps & {below: string, members: string}} props - Levels, ratios, conditions and the fodder.
 * @returns {React.ReactElement} Waste table.
 */
export const TreesAnchorWaste = (
  props: AnchorProps & { below: string; members: string },
): React.ReactElement => {
  const ratios = numbers(props.ratios);
  const members = Number(props.members);
  return (
    <Table>
      {numHeads([
        'Level',
        'Peer',
        'Fodder',
        ...ratios.flatMap((r) => [
          `Wasted on a peer, r ${r}`,
          `Wasted on fodder, r ${r}`,
          `Fodder dropped of ${members}, r ${r}`,
        ]),
      ])}
      <tbody>
        {numbers(props.levels).map((level) => {
          const a = referenceAt(props, level);
          const fodder = peerHp(Math.max(1, level - Number(props.below)));
          return (
            <tr key={level}>
              {numCells([
                level,
                peerHp(level),
                fodder,
                ...ratios.flatMap((r) => [
                  num(waste(r * a, peerHp(level))),
                  num(waste(r * a, fodder)),
                  formationDrops(r * a, fodder, members),
                ]),
              ])}
            </tr>
          );
        })}
      </tbody>
    </Table>
  );
};

/**
 * Renders turns that mix a cast with swings, the anchored cast taken at one ratio.
 *
 * @param {FightProps & {levels: string, ratio: string, gish: string, half: string}} props - Levels, ratio, conditions and the two builds.
 * @returns {React.ReactElement} Mixed turn table.
 */
export const TreesMixedTurns = (
  props: FightProps & {
    levels: string;
    ratio: string;
    gish: string;
    half: string;
  },
): React.ReactElement => {
  const f = fightOf(props);
  const gish = parseBuild(props.gish);
  const half = parseBuild(props.half);
  return (
    <Table>
      {numHeads([
        'Level',
        'Peer',
        'Anchored cast',
        'Cast alone',
        'Gish, cast and Minor swing',
        'Half caster, Assault and Minor swing',
        'Half caster, cast and Assault',
        'Half caster, two Assaults',
        'Top cast sized at one peer',
      ])}
      <tbody>
        {numbers(props.levels).map((level) => {
          const cast = Number(props.ratio) * referenceAt(props, level);
          const peer = peerHp(level);
          const g = turnAt(gish, level, f);
          const h = turnAt(half, level, f);
          const second = turnAt({ ...half, flatCap: 1 }, level, f);
          return (
            <tr key={level}>
              {numCells([
                level,
                peer,
                num(cast),
                share(cast / peer),
                share((cast + g.turn - g.assault) / peer),
                share(h.turn / peer),
                share((cast + h.turn) / peer),
                share((h.turn + second.assault) / peer),
                share(1),
              ])}
            </tr>
          );
        })}
      </tbody>
    </Table>
  );
};
