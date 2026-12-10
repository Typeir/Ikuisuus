/**
 * @fileoverview Money formatter tests
 * @description Covers coins, unit conversions, axis labels, percent, number formatting and the money view.
 *
 * @module tests/unit/src/modules/labs-economy/domain/lib/money
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { describe, expect, it } from 'vitest';
import {
  axisCoin,
  coins,
  CP,
  GP_PER_LABOUR_DAY,
  inUnit,
  kcal,
  KCAL_PER_GP,
  labourDays,
  num,
  pct,
  SP,
  trim,
  wheat,
  WHEAT_KCAL_PER_KG,
} from '@/modules/labs-economy/domain/lib/money';

describe('constants', () => {
  it('matches the artifact', () => {
    expect([CP, SP, KCAL_PER_GP, WHEAT_KCAL_PER_KG, GP_PER_LABOUR_DAY]).toEqual(
      [0.01, 0.1, 100000, 3270, 0.2],
    );
  });
});

describe('trim', () => {
  it('keeps 0, 1 or 2 decimals by size', () => {
    expect(trim(1234.56)).toBe('1,235');
    expect(trim(12.345)).toBe('12.3');
    expect(trim(1.235)).toBe('1.24');
  });
});

describe('coins', () => {
  it('handles missing and zero values', () => {
    expect(coins(null)).toBe('no market');
    expect(coins(undefined)).toBe('no market');
    expect(coins(Number.NaN)).toBe('no market');
    expect(coins(0)).toBe('0');
  });
  it('prefixes debts with a minus sign', () => {
    expect(coins(-0.2)).toBe('−2 sp');
  });
  it('shows the magic and art sectors in gp from 1 gp', () => {
    expect(coins(50, 'magic')).toBe('50 gp');
    expect(coins(1500, 'art')).toBe('1,500 gp');
    expect(coins(0.5, 'magic')).toBe('5 sp');
  });
  it('shows mundane goods in cp and sp', () => {
    expect(coins(0.04)).toBe('4 cp');
    expect(coins(0.005)).toBe('0.5 cp');
    expect(coins(0.19)).toBe('1 sp 9 cp');
    expect(coins(0.2)).toBe('2 sp');
    expect(coins(40)).toBe('400 sp');
    expect(coins(1234.5)).toBe('12,345 sp');
  });
});

describe('labourDays', () => {
  it('formats fractions, days and years', () => {
    expect(labourDays(null)).toBe('');
    expect(labourDays(undefined)).toBe('');
    expect(labourDays(-0.4)).toBe('−2 days');
    expect(labourDays(0.1)).toBe('0.5 of a day');
    expect(labourDays(0.2)).toBe('1 day');
    expect(labourDays(50)).toBe('250 days');
    expect(labourDays(200)).toBe('1,000 days (4 years)');
  });
});

describe('wheat', () => {
  it('formats burdens and tonnes', () => {
    expect(wheat(null)).toBe('');
    expect(wheat(-0.0327)).toBe('−1 burden of wheat');
    expect(wheat(1)).toBe('30.6 burdens of wheat');
    expect(wheat(100)).toBe('3.06 t of wheat');
  });
});

describe('kcal', () => {
  it('formats kcal and millions', () => {
    expect(kcal(null)).toBe('');
    expect(kcal(-0.2)).toBe('−20,000 kcal');
    expect(kcal(50)).toBe('5 M kcal');
  });
});

describe('inUnit', () => {
  it('dispatches on the unit', () => {
    expect(inUnit(0.2, 'mundane', 'days')).toBe('1 day');
    expect(inUnit(1, 'mundane', 'wheat')).toBe('30.6 burdens of wheat');
    expect(inUnit(0.2, 'mundane', 'kcal')).toBe('20,000 kcal');
    expect(inUnit(50, 'magic', 'coin')).toBe('50 gp');
    expect(inUnit(null, 'mundane', 'days')).toBe('');
  });
});

describe('axisCoin', () => {
  it('labels cp, sp and gp', () => {
    expect(axisCoin(0.01)).toBe('1 cp');
    expect(axisCoin(0.1)).toBe('1 sp');
    expect(axisCoin(1000)).toBe('1,000 gp');
  });
});

describe('pct and num', () => {
  it('formats en-GB numbers', () => {
    expect(pct(0.456)).toBe('46%');
    expect(num(1234.56)).toBe('1,234.6');
    expect(num(1234.567, 2)).toBe('1,234.57');
  });
});
