/**
 * @fileoverview Unit tests for the readers of monster prose.
 *
 * @module tests/unit/scripts/metadata/monster/prose.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import {
  recognizeAutoFail,
  recognizeChargeRecharge,
  recognizeDC,
  recognizeDeclareResolve,
  recognizeHitLine,
  recognizeMultiattack,
  recognizePhaseThreshold,
  recognizeRange,
  recognizeSave,
} from '@scripts/metadata/monster/prose';
import { describe, expect, it } from 'vitest';

describe('recognizeDC', () => {
  it('reads a flat difficulty and a formula', () => {
    expect(recognizeDC('against DC 14')).toEqual({ flat: 14 });
    expect(recognizeDC('DC 10 + Tier + CHA)')).toEqual({
      formula: '10 + Tier + CHA',
    });
    expect(recognizeDC('save DEX')).toBeNull();
  });
});

describe('recognizeSave', () => {
  it('reads both spellings with the difficulty', () => {
    expect(recognizeSave('the target saves DEX against DC 15')).toEqual({
      ability: 'dex',
      dc: { flat: 15 },
    });
    expect(recognizeSave('a Wisdom saving throw')?.ability).toBe('wis');
  });

  it('skips a mention and reads the save after it', () => {
    expect(
      recognizeSave('It has advantage on STR saves. Targets save CON.')?.ability,
    ).toBe('con');
  });

  it('gives nothing without a save', () => {
    expect(recognizeSave('make a check')).toBeNull();
  });
});

describe('recognizeRange', () => {
  it('reads the distance and the shape', () => {
    expect(recognizeRange('a [= 12 stride =] cone')).toEqual({
      distance: 12,
      shape: 'cone',
    });
    expect(recognizeRange('within [= 6 stride =]')).toEqual({ distance: 6 });
    expect(recognizeRange('nearby')).toBeNull();
  });
});

describe('recognizeHitLine', () => {
  it('reads the average, the dice and the type', () => {
    expect(recognizeHitLine('On a hit, 21 ([% 3d6 +10 slashing %])')).toEqual({
      average: 21,
      dice: '3d6 +10',
      type: 'slashing',
    });
  });

  it('reads a hit without an average', () => {
    expect(recognizeHitLine('**Hit**: [% 4d12 +8 force %]')).toEqual({
      dice: '4d12 +8',
      type: 'force',
    });
  });

  it('gives nothing for other damage', () => {
    expect(recognizeHitLine('it takes [% 1d6 fire %]')).toBeNull();
  });
});

describe('recognizeMultiattack', () => {
  it('reads each attack and its count', () => {
    expect(
      recognizeMultiattack('Multiattack\nIt makes two claw attacks and one bite attack.')
        ?.attacks,
    ).toEqual([
      { name: 'claw', count: 2 },
      { name: 'bite', count: 1 },
    ]);
  });

  it('reads a choice and a condition', () => {
    const read = recognizeMultiattack(
      'Multiattack\nIt makes two claw attacks or one slam attack while enraged.',
    );
    expect(read).toMatchObject({ mode: 'exclusive', condition: 'enraged' });
  });

  it('gives nothing without attacks', () => {
    expect(recognizeMultiattack('It attacks once.')).toBeNull();
  });
});

describe('recognizePhaseThreshold', () => {
  it('reads the threshold and the slain phase', () => {
    expect(recognizePhaseThreshold('Bloodied (50%)')).toEqual({
      name: 'bloodied',
      threshold: 50,
    });
    expect(recognizePhaseThreshold('Slain')?.threshold).toBe('slain');
    expect(recognizePhaseThreshold('Actions')).toBeNull();
  });
});

describe('recognizeDeclareResolve', () => {
  it('reads the marker', () => {
    expect(recognizeDeclareResolve('**Declare:** Choose')).toEqual({
      phase: 'declare',
    });
    expect(recognizeDeclareResolve('Choose')).toBeNull();
  });
});

describe('recognizeAutoFail', () => {
  it('tells failure from success', () => {
    expect(recognizeAutoFail('automatically fails saving throws')).toEqual({
      fails: true,
    });
    expect(recognizeAutoFail('automatically succeeds saving throws')).toEqual({
      fails: false,
    });
    expect(recognizeAutoFail('saves normally')).toBeNull();
  });
});

describe('recognizeChargeRecharge', () => {
  it('reads the charges and the die range', () => {
    expect(recognizeChargeRecharge('(4 charges, Recharge 4–6)')).toEqual({
      charges: 4,
      min: 4,
      max: 6,
    });
    expect(recognizeChargeRecharge('(2 charges, Recharge 6)')?.max).toBe(6);
    expect(recognizeChargeRecharge('(Recharge 5-6)')).toBeNull();
  });
});
