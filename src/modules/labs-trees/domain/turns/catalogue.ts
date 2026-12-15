/**
 * @fileoverview Named builds, the space of builds around them and sweeps over that space.
 *
 * @module modules/labs-trees/domain/turns/catalogue
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-14
 */

import type { Build, Grand, Spread, Track } from './build';
import { median, peerHp, turnAt, type Fight } from './turn';

/**
 * Rounds a build needs to drop a peer at one level, over a space of builds.
 *
 * @interface RoundsRow
 * @property {number} level - Level.
 * @property {number} builds - Builds measured.
 * @property {number} low - Fewest rounds.
 * @property {number} mid - Median rounds.
 * @property {number} high - Most rounds.
 * @property {number} inside - Builds inside the band.
 * @property {string} fastest - Build with the fewest rounds.
 * @property {string} slowest - Build with the most rounds.
 */
export interface RoundsRow {
  level: number;
  builds: number;
  low: number;
  mid: number;
  high: number;
  inside: number;
  fastest: string;
  slowest: string;
}

/**
 * Plain two-hander of the labs martial table.
 *
 * @constant PLAIN
 * @type {Build}
 */
export const PLAIN: Build = {
  name: 'Two-hander',
  track: 'martial',
  rank: 1,
  spread: 'main',
  die: 10,
  tough: 0,
  conRank: 0,
  weapon: 4,
  minor: 4,
  flat: 0,
  grand: 'none',
  pour: false,
  offMod: false,
  flatCap: null,
  aim: 0,
};

/**
 * Named builds.
 *
 * @constant BUILDS
 * @type {readonly Build[]}
 */
export const BUILDS: readonly Build[] = [
  PLAIN,
  { ...PLAIN, name: 'Warrior', track: 'fighter', rank: 2, grand: 'heavy' },
  { ...PLAIN, name: 'Berserker', die: 12, pour: true },
  { ...PLAIN, name: 'Dual wielder', weapon: 2, minor: 2, flatCap: 1 },
  { ...PLAIN, name: 'Sword and shield', weapon: 2, minor: 2, flat: 2 },
  { ...PLAIN, name: 'Archer', die: 8, weapon: 3, minor: 3, aim: 0.1 },
  { ...PLAIN, name: 'Gunner', die: 8, weapon: 3, minor: null },
  { ...PLAIN, name: 'Half caster', track: 'half' },
  { ...PLAIN, name: 'Tank', die: 12, tough: 3, conRank: 1, spread: 'con' },
];

/**
 * Build fields a spec may override, by how the text is read.
 *
 * @constant FIELDS
 * @type {Readonly<Record<string, 'text' | 'number' | 'flag' | 'slot'>>}
 */
const FIELDS: Readonly<Record<string, 'text' | 'number' | 'flag' | 'slot'>> = {
  name: 'text',
  track: 'text',
  spread: 'text',
  grand: 'text',
  rank: 'number',
  die: 'number',
  tough: 'number',
  conRank: 'number',
  weapon: 'number',
  flat: 'number',
  aim: 'number',
  pour: 'flag',
  offMod: 'flag',
  minor: 'slot',
  flatCap: 'slot',
};

/**
 * Parses a spec such as `Warrior|spread=half|name=Warrior, half`.
 *
 * @function parseBuild
 * @param {string} text - Named build and its overrides.
 * @returns {Build} Build, the plain two-hander when the name is unknown.
 */
export function parseBuild(text: string): Build {
  const [name, ...pairs] = text.split('|').map((p) => p.trim());
  const base = BUILDS.find((b) => b.name === name) ?? PLAIN;
  const read: Record<string, (v: string) => unknown> = {
    text: (v) => v,
    number: Number,
    flag: (v) => v === 'true',
    slot: (v) => (v === 'none' ? null : Number(v)),
  };
  const over = pairs.flatMap((pair) => {
    const [key, value] = pair.split('=').map((p) => p.trim());
    return FIELDS[key] ? [[key, read[FIELDS[key]](value)]] : [];
  });
  return { ...base, ...Object.fromEntries(over) };
}

/**
 * Parses specs joined by `;`.
 *
 * @function parseBuilds
 * @param {string} text - Specs.
 * @returns {Build[]} Builds in order.
 */
export function parseBuilds(text: string): Build[] {
  return text.split(';').map(parseBuild);
}

/**
 * Weapon setups of the build space.
 *
 * @constant CHASSIS
 * @type {ReadonlyArray<Partial<Build> & {name: string}>}
 */
const CHASSIS: ReadonlyArray<Partial<Build> & { name: string }> = [
  ...(['none', 'heavy'] as const).flatMap((grand: Grand) => [
    { name: `two-hander, Grand Blows ${grand}`, grand },
    {
      name: `two-hander of three finishes, Grand Blows ${grand}`,
      weapon: 6,
      minor: 6,
      grand,
    },
  ]),
  { name: 'one hand and shield', weapon: 2, minor: 2 },
  { name: 'one hand and shield, Dueling', weapon: 2, minor: 2, flat: 2 },
  { name: 'two weapons', weapon: 2, minor: 2, flatCap: 1 },
  {
    name: 'two weapons, Two-Weapon Fighting',
    weapon: 2,
    minor: 2,
    flatCap: 1,
    offMod: true,
  },
  { name: 'bow', weapon: 3, minor: 3 },
  { name: 'bow, Archery', weapon: 3, minor: 3, aim: 0.1 },
  { name: 'gun', weapon: 3, minor: null },
];

/**
 * Feature lines of the build space with the ranks each may hold.
 *
 * @constant LINES
 * @type {ReadonlyArray<{name: string, track: Track, rank: number, pour: boolean}>}
 */
const LINES: ReadonlyArray<{
  name: string;
  track: Track;
  rank: number;
  pour: boolean;
}> = [
  { name: 'fighter, Proficient', track: 'fighter', rank: 1, pour: false },
  { name: 'fighter, Expert', track: 'fighter', rank: 2, pour: false },
  { name: 'fighter, Savant', track: 'fighter', rank: 3, pour: false },
  { name: 'martial, Proficient', track: 'martial', rank: 1, pour: false },
  { name: 'martial, Expert', track: 'martial', rank: 2, pour: false },
  { name: 'martial, Proficient, Pour', track: 'martial', rank: 1, pour: true },
  { name: 'martial, Expert, Pour', track: 'martial', rank: 2, pour: true },
  { name: 'half caster, Proficient', track: 'half', rank: 1, pour: false },
];

/**
 * Returns every build of the space.
 *
 * @function buildSpace
 * @returns {Build[]} One build per line, weapon setup and spread.
 */
export function buildSpace(): Build[] {
  const spreads: Spread[] = ['main', 'half', 'con'];
  return LINES.flatMap((line) =>
    CHASSIS.flatMap((chassis) =>
      spreads.map((spread) => ({
        ...PLAIN,
        ...chassis,
        track: line.track,
        rank: line.rank,
        pour: line.pour,
        spread,
        name: `${line.name}; ${chassis.name}; points ${spread}`,
      })),
    ),
  );
}

/**
 * Returns the rounds a build needs to drop a peer.
 *
 * @function roundsToDrop
 * @param {Build} b - Build.
 * @param {number} level - Level.
 * @param {Fight} f - Conditions.
 * @returns {number} Peer hit points over the expected turn.
 */
export function roundsToDrop(b: Build, level: number, f: Fight): number {
  return peerHp(level) / turnAt(b, level, f).turn;
}

/**
 * Sweeps the rounds to drop a peer over a space of builds.
 *
 * @function roundsSweep
 * @param {readonly Build[]} space - Builds.
 * @param {readonly number[]} levels - Levels.
 * @param {Fight} f - Conditions.
 * @param {readonly [number, number]} band - Fewest and most rounds that count as inside.
 * @returns {RoundsRow[]} One row per level.
 */
export function roundsSweep(
  space: readonly Build[],
  levels: readonly number[],
  f: Fight,
  band: readonly [number, number],
): RoundsRow[] {
  return levels.map((level) => {
    const all = space
      .map((b) => ({ name: b.name, rounds: roundsToDrop(b, level, f) }))
      .sort((a, b) => a.rounds - b.rounds);
    const rounds = all.map((r) => r.rounds);
    return {
      level,
      builds: all.length,
      low: rounds[0],
      mid: median(rounds),
      high: rounds[rounds.length - 1],
      inside: rounds.filter((r) => r >= band[0] && r <= band[1]).length,
      fastest: all[0].name,
      slowest: all[all.length - 1].name,
    };
  });
}
