/**
 * @fileoverview Casts and damage of a rote stored above its spell level, per raise variant.
 *
 * @module modules/labs-trees/domain/spells/raise
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-11
 */

/**
 * Cast loss of a raised rote.
 *
 * @typedef {'flat' | 'none' | 'ratio'} CastLoss
 */
export type CastLoss = 'flat' | 'none' | 'ratio';

/**
 * Target of an Overcast step.
 *
 * @typedef {'cast' | 'rote'} StepOn
 */
export type StepOn = 'cast' | 'rote';

/**
 * One raise variant.
 *
 * @interface RaiseVariant
 * @property {CastLoss} loss - Cast loss.
 * @property {StepOn} stepOn - Target of an Overcast step.
 * @property {number} add - Attunement a rote costs above its level.
 */
export interface RaiseVariant {
  loss: CastLoss;
  stepOn: StepOn;
  add: number;
}

/**
 * Named mode of a rote.
 *
 * @interface RoteMode
 * @property {number} from - Level the mode opens at.
 * @property {number} perCast - Output of one cast in the mode.
 */
export interface RoteMode {
  from: number;
  perCast: number;
}

/**
 * Rote at its own spell level.
 *
 * @interface Rote
 * @property {number} level - Spell level.
 * @property {number} casts - Casts the rote holds.
 * @property {number} perCast - Output of one cast.
 * @property {number} step - Output one Overcast step adds.
 * @property {RoteMode[]} [modes] - Named modes.
 */
export interface Rote {
  level: number;
  casts: number;
  perCast: number;
  step: number;
  modes?: RoteMode[];
}

/**
 * Every raise variant.
 *
 * @constant RAISE_VARIANTS
 * @type {readonly RaiseVariant[]}
 */
export const RAISE_VARIANTS: readonly RaiseVariant[] = (
  ['flat', 'none', 'ratio'] as const
).flatMap((loss) =>
  (['cast', 'rote'] as const).flatMap((stepOn) =>
    [1, 0].map((add) => ({ loss, stepOn, add })),
  ),
);

/**
 * Returns the attunement a rote costs at a level.
 *
 * @function rotePrice
 * @param {number} level - Stored level.
 * @param {number} add - Attunement above the level.
 * @returns {number} Attunement.
 */
export function rotePrice(level: number, add: number): number {
  return level + add;
}

/**
 * Returns the casts a rote keeps when it is stored at a level.
 *
 * @function raisedCasts
 * @param {Rote} rote - Rote.
 * @param {number} to - Stored level.
 * @param {RaiseVariant} v - Raise variant.
 * @returns {number} Casts, at least 1.
 */
export function raisedCasts(rote: Rote, to: number, v: RaiseVariant): number {
  if (v.loss === 'none') return rote.casts;
  const kept =
    v.loss === 'flat'
      ? rote.casts - (to - rote.level)
      : Math.floor(
          (rote.casts * rotePrice(rote.level, v.add)) / rotePrice(to, v.add),
        );
  return Math.max(1, kept);
}

/**
 * Returns the output of a rote stored at a level in its best open mode.
 *
 * @function raisedTotal
 * @param {Rote} rote - Rote.
 * @param {number} to - Stored level.
 * @param {RaiseVariant} v - Raise variant.
 * @returns {number} Output of the whole rote.
 */
export function raisedTotal(rote: Rote, to: number, v: RaiseVariant): number {
  const casts = raisedCasts(rote, to, v);
  const steps = to - rote.level;
  const stepped =
    v.stepOn === 'cast'
      ? casts * (rote.perCast + rote.step * steps)
      : casts * rote.perCast + rote.step * steps;
  const mode = (rote.modes ?? [])
    .filter((m) => m.from <= to)
    .reduce((best, m) => Math.max(best, m.perCast), 0);
  return Math.max(stepped, casts * mode);
}

/**
 * Returns the mean output of one cast of a rote stored at a level.
 *
 * @function raisedPerCast
 * @param {Rote} rote - Rote.
 * @param {number} to - Stored level.
 * @param {RaiseVariant} v - Raise variant.
 * @returns {number} Output per cast.
 */
export function raisedPerCast(rote: Rote, to: number, v: RaiseVariant): number {
  return raisedTotal(rote, to, v) / raisedCasts(rote, to, v);
}

/**
 * Returns the output the same attunement buys in rotes at the spell's own level.
 *
 * @function budgetCeiling
 * @param {Rote} rote - Rote.
 * @param {number} to - Stored level.
 * @param {number} add - Attunement a rote costs above its level.
 * @returns {number} Output of the base rotes.
 */
export function budgetCeiling(rote: Rote, to: number, add: number): number {
  return (
    (rote.casts * rote.perCast * rotePrice(to, add)) /
    rotePrice(rote.level, add)
  );
}

/**
 * Returns the gain per cast a rote needs to break even after losing one cast per level.
 *
 * @function breakEvenGain
 * @param {number} casts - Casts at the spell's own level.
 * @param {number} steps - Levels raised.
 * @returns {number} Gain as a fraction of one cast.
 */
export function breakEvenGain(casts: number, steps: number): number {
  return casts / Math.max(1, casts - steps) - 1;
}
