/**
 * @fileoverview catalogue tests
 * @description Checks the named builds, the spec parser and the sweep of the build space.
 *
 * @module tests/unit/src/modules/labs-trees/domain/turns/catalogue
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-14
 */

import { describe, expect, it } from 'vitest';

import {
  BUILDS,
  buildSpace,
  parseBuild,
  parseBuilds,
  PLAIN,
  roundsSweep,
  roundsToDrop,
} from '@/modules/labs-trees/domain/turns/catalogue';
import { peerHp, turnAt } from '@/modules/labs-trees/domain/turns/turn';

const OPEN = { p: 0.65, dr: 0, rule: 'steps' as const };

describe('BUILDS', () => {
  it('names each build once', () => {
    const names = BUILDS.map((b) => b.name);
    expect(new Set(names).size).toBe(names.length);
    expect(names).toContain('Warrior');
    expect(names).toContain('Tank');
  });
});

describe('parseBuild', () => {
  it('returns a named build', () => {
    expect(parseBuild('Warrior')).toEqual(BUILDS[1]);
    expect(parseBuild('nobody')).toEqual(PLAIN);
  });

  it('applies overrides by field kind', () => {
    const b = parseBuild(
      'Warrior | spread=half | grand=none | rank=3 | pour=true | minor=none | flatCap=1 | name=Warrior, bare',
    );
    expect(b).toMatchObject({
      name: 'Warrior, bare',
      track: 'fighter',
      spread: 'half',
      grand: 'none',
      rank: 3,
      pour: true,
      minor: null,
      flatCap: 1,
    });
  });

  it('ignores a field it does not know', () => {
    expect(parseBuild('Warrior|speed=9')).toEqual(BUILDS[1]);
  });

  it('parses several specs', () => {
    expect(parseBuilds('Archer;Gunner|aim=0.1').map((b) => b.aim)).toEqual([
      0.1, 0.1,
    ]);
  });
});

describe('buildSpace', () => {
  it('holds one build per line, weapon setup and spread', () => {
    const space = buildSpace();
    expect(space).toHaveLength(8 * 11 * 3);
    expect(new Set(space.map((b) => b.name)).size).toBe(space.length);
  });

  it('keeps the half caster on its own line and rank', () => {
    const halves = buildSpace().filter((b) => b.track === 'half');
    expect(halves.every((b) => b.rank === 1 && !b.pour)).toBe(true);
  });
});

describe('roundsToDrop and roundsSweep', () => {
  it('divides the peer by the expected turn', () => {
    expect(roundsToDrop(PLAIN, 7, OPEN)).toBe(
      peerHp(7) / turnAt(PLAIN, 7, OPEN).turn,
    );
  });

  it('orders the rounds and counts the builds inside the band', () => {
    const [row] = roundsSweep(BUILDS, [7], OPEN, [1.5, 2.5]);
    expect(row.builds).toBe(BUILDS.length);
    expect(row.low).toBeLessThanOrEqual(row.mid);
    expect(row.mid).toBeLessThanOrEqual(row.high);
    expect(row.inside).toBe(
      BUILDS.filter((b) => {
        const r = roundsToDrop(b, 7, OPEN);
        return r >= 1.5 && r <= 2.5;
      }).length,
    );
    expect(roundsToDrop(parseBuild(row.fastest), 7, OPEN)).toBe(row.low);
    expect(roundsToDrop(parseBuild(row.slowest), 7, OPEN)).toBe(row.high);
  });

  it('takes more rounds at a lower chance to hit for every build of the space', () => {
    for (const b of buildSpace())
      for (const level of [1, 7, 14, 28])
        expect(roundsToDrop(b, level, { ...OPEN, p: 0.5 })).toBeGreaterThan(
          roundsToDrop(b, level, OPEN),
        );
  });

  it('gives a fighter at least the turn of a martial of the same build', () => {
    const space = buildSpace();
    for (const m of space.filter(
      (b) => b.track === 'martial' && !b.pour && b.rank === 1,
    )) {
      const twin = space.find(
        (b) =>
          b.name ===
          m.name.replace('martial, Proficient', 'fighter, Proficient'),
      );
      for (let level = 1; level <= 30; level++)
        expect(turnAt(twin ?? m, level, OPEN).turn).toBeGreaterThanOrEqual(
          turnAt(m, level, OPEN).turn,
        );
    }
  });
});
