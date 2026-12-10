/**
 * @fileoverview Coin, labour, wheat and calorie formatting for atlas prices held in gp.
 *
 * @module modules/labs-economy/domain/lib/money
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

/** One copper piece in gp. */
export const CP = 0.01;

/** One silver piece in gp. */
export const SP = 0.1;

/** Calories one gp buys of the staple at source. */
export const KCAL_PER_GP = 100000;

/** Calories in one burden of wheat. */
export const WHEAT_KCAL_PER_KG = 3270;

/** Price of one labourer's day in gp. */
export const GP_PER_LABOUR_DAY = 0.2;

/** Formatter with no decimals. */
const nf0 = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 });

/** Formatter with at most one decimal. */
const nf1 = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });

/** Formatter with at most two decimals. */
const nf2 = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 });

/**
 * Formats a number with 0 decimals from 100 and at most 1 from 10 and else at most 2.
 *
 * @function trim
 * @param {number} n - Value to format.
 * @returns {string} en-GB text.
 */
export function trim(n: number): string {
  if (n >= 100) return nf0.format(n);
  if (n >= 10) return nf1.format(n);
  return nf2.format(n);
}

/**
 * Formats a gp price as coins, sp and cp for mundane goods and gp for the magic and art sectors from 1 gp.
 *
 * @function coins
 * @param {number | null | undefined} gp - Price in gp.
 * @param {string} [sector='mundane'] - Price sector.
 * @returns {string} Coin text, `no market` for a missing price.
 */
export function coins(
  gp: number | null | undefined,
  sector: string = 'mundane',
): string {
  if (gp === null || gp === undefined || Number.isNaN(gp)) return 'no market';
  if (gp === 0) return '0';
  if (gp < 0) return '−' + coins(-gp, sector);
  const cpTotal = Math.round((gp / CP) * 10) / 10;
  if (sector === 'magic' || sector === 'art') {
    if (gp >= 1) return `${trim(gp)} gp`;
    return coins(gp, 'mundane');
  }
  if (cpTotal < 10) return `${trim(cpTotal)} cp`;
  const sp = gp / SP;
  if (sp < 100) {
    const cpWhole = Math.round(cpTotal);
    const whole = Math.floor(cpWhole / 10);
    const rest = cpWhole - whole * 10;
    return rest > 0 ? `${whole} sp ${rest} cp` : `${whole} sp`;
  }
  return `${nf0.format(Math.round(sp))} sp`;
}

/**
 * Formats a gp price as labourer's days.
 *
 * @function labourDays
 * @param {number | null | undefined} gp - Price in gp.
 * @returns {string} Days text, empty for a missing price.
 */
export function labourDays(gp: number | null | undefined): string {
  if (gp === null || gp === undefined) return '';
  if (gp < 0) return '−' + labourDays(-gp);
  const d = gp / GP_PER_LABOUR_DAY;
  if (d < 1) return `${trim(d)} of a day`;
  if (d >= 250 * 3) return `${nf0.format(d)} days (${trim(d / 250)} years)`;
  return `${trim(d)} day${d === 1 ? '' : 's'}`;
}

/**
 * Formats a gp price as burdens or tonnes of wheat.
 *
 * @function wheat
 * @param {number | null | undefined} gp - Price in gp.
 * @returns {string} Wheat text, empty for a missing price.
 */
export function wheat(gp: number | null | undefined): string {
  if (gp === null || gp === undefined) return '';
  if (gp < 0) return '−' + wheat(-gp);
  const kg = (gp * KCAL_PER_GP) / WHEAT_KCAL_PER_KG;
  if (kg >= 1000) return `${trim(kg / 1000)} t of wheat`;
  return `${trim(kg)} burden${kg === 1 ? '' : 's'} of wheat`;
}

/**
 * Formats a gp price as calories.
 *
 * @function kcal
 * @param {number | null | undefined} gp - Price in gp.
 * @returns {string} Calorie text, empty for a missing price.
 */
export function kcal(gp: number | null | undefined): string {
  if (gp === null || gp === undefined) return '';
  if (gp < 0) return '−' + kcal(-gp);
  const k = gp * KCAL_PER_GP;
  if (k >= 1e6) return `${trim(k / 1e6)} M kcal`;
  return `${nf0.format(k)} kcal`;
}

/**
 * Formats a gp price in the unit the unit switch selects and in coins for an unknown unit.
 *
 * @function inUnit
 * @param {number | null} gp - Price in gp.
 * @param {string} sector - Price sector.
 * @param {string} unit - Unit key `days`, `wheat`, `kcal` or `coin`.
 * @returns {string} Price text.
 */
export function inUnit(
  gp: number | null,
  sector: string,
  unit: string,
): string {
  if (unit === 'days') return labourDays(gp);
  if (unit === 'wheat') return wheat(gp);
  if (unit === 'kcal') return kcal(gp);
  return coins(gp, sector);
}

/**
 * Labels a log-axis tick in cp below 1 sp and in sp below 1 gp and else in gp.
 *
 * @function axisCoin
 * @param {number} gp - Tick value in gp.
 * @returns {string} Tick label.
 */
export function axisCoin(gp: number): string {
  if (gp < 0.1) return `${trim(gp / CP)} cp`;
  if (gp < 1) return `${trim(gp / SP)} sp`;
  return `${trim(gp)} gp`;
}

/**
 * Formats a fraction as a whole percent.
 *
 * @function pct
 * @param {number} x - Fraction.
 * @returns {string} Percent text.
 */
export function pct(x: number): string {
  return `${nf0.format(x * 100)}%`;
}

/**
 * Formats a number in en-GB with at most the given decimals.
 *
 * @function num
 * @param {number} x - Value.
 * @param {number} [digits=1] - Maximum fraction digits.
 * @returns {string} Number text.
 */
export function num(x: number, digits: number = 1): string {
  return new Intl.NumberFormat('en-GB', {
    maximumFractionDigits: digits,
  }).format(x);
}
