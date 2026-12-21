/**
 * @fileoverview urFuzz tests
 * @description Checks the band of each worked spell across builds and its drawing.
 *
 * @module tests/unit/src/modules/labs-trees/domain/turns/urFuzz
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-20
 */

import { describe, expect, it } from 'vitest';

import {
  BUILDS,
  parseBuild,
} from '@/modules/labs-trees/domain/turns/catalogue';
import { UR_KNOBS, urSpells } from '@/modules/labs-trees/domain/turns/ur';
import { urBands, urBandSvg } from '@/modules/labs-trees/domain/turns/urFuzz';

const FIGHT = { p: 0.65, dr: 0, rule: 'steps' as const };
const FLOOR = parseBuild('Two-hander|rank=3');

describe('urBands', () => {
  const bands = urBands(FLOOR, BUILDS, FIGHT, UR_KNOBS);

  it('returns one band a worked spell with one pin a build', () => {
    expect(bands.map((b) => b.name)).toEqual(
      urSpells(FLOOR, FIGHT, UR_KNOBS).map((r) => r.name),
    );
    expect(bands[0].by.map((p) => p.build)).toEqual(BUILDS.map((b) => b.name));
  });

  it('gives a spell with no rider a band of no width and no flag', () => {
    const pyro = bands[0];
    expect(pyro.name).toBe('Pyroblast');
    expect(pyro.lo).toBeCloseTo(pyro.hi, 9);
    expect(pyro.at).toBeCloseTo(27.72, 2);
    expect(pyro.flagged).toBe(false);
  });

  it('flags a spell with any approximate Ur and spans its builds', () => {
    const blast = bands.find((b) => b.name === 'Mind Blast');
    expect(blast).toBeDefined();
    if (!blast) return;
    expect(blast.fuzz).toBeGreaterThan(0);
    expect(blast.flagged).toBe(true);
    expect(blast.at).toBeCloseTo(44.2, 1);
    expect(blast.hi).toBeGreaterThan(blast.lo);
    expect(blast.lo).toBeLessThanOrEqual(blast.at);
    expect(blast.hi).toBeGreaterThanOrEqual(blast.at);
    expect(blast.lo).toBeCloseTo(
      Math.min(blast.at, ...blast.by.map((p) => p.total)),
      9,
    );
  });
});

describe('urBandSvg', () => {
  it('draws an axis, a band, a pin a build, a tick and three labels', () => {
    const band = urBands(FLOOR, BUILDS, FIGHT, UR_KNOBS).find(
      (b) => b.name === 'Mind Blast',
    );
    expect(band).toBeDefined();
    if (!band) return;
    const svg = urBandSvg(band);
    const kids = svg.children ?? [];
    expect(svg.tag).toBe('svg');
    expect(kids.filter((k) => k.tag === 'circle')).toHaveLength(BUILDS.length);
    expect(kids.filter((k) => k.tag === 'rect')).toHaveLength(1);
    expect(kids.filter((k) => k.tag === 'line')).toHaveLength(2);
    expect(kids.filter((k) => k.tag === 'text').map((k) => k.text)).toEqual([
      band.lo.toFixed(1),
      band.hi.toFixed(1),
      band.at.toFixed(1),
    ]);
    expect(String(svg.attrs['aria-label'])).toContain('Mind Blast total');
  });
});
