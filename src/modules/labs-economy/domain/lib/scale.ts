/**
 * @fileoverview Continuous log and linear scales with d3-scale 4.0.2 arithmetic and d3-array 3.2.4 ticks.
 *
 * @module modules/labs-economy/domain/lib/scale
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

/**
 * A scale that maps a domain value to a range value and lists its ticks.
 *
 * @interface ContinuousScale
 * @property {(count: number) => number[]} ticks - Tick values for a requested count.
 */
export interface ContinuousScale {
  (v: number): number;
  ticks: (count: number) => number[];
}

/** Threshold of the step error for a factor of 10. */
const E10 = Math.sqrt(50);

/** Threshold of the step error for a factor of 5. */
const E5 = Math.sqrt(10);

/** Threshold of the step error for a factor of 2. */
const E2 = Math.sqrt(2);

/**
 * Returns the map from a domain interval to [0, 1], or the constant 0.5 for an empty interval.
 *
 * @function normalize
 * @param {number} a - Interval start.
 * @param {number} b - Interval end.
 * @returns {(x: number) => number} Normaliser.
 */
function normalize(a: number, b: number): (x: number) => number {
  const w = b - a;
  if (w) return (x) => (x - a) / w;
  const c = Number.isNaN(w) ? NaN : 0.5;
  return () => c;
}

/**
 * Returns the linear interpolator between two numbers.
 *
 * @function interpolate
 * @param {number} a - Value at t = 0.
 * @param {number} b - Value at t = 1.
 * @returns {(t: number) => number} Interpolator.
 */
function interpolate(a: number, b: number): (t: number) => number {
  return (t) => a * (1 - t) + b * t;
}

/**
 * Returns the two-point map from a transformed domain to a range.
 *
 * @function bimap
 * @param {[number, number]} d - Transformed domain.
 * @param {[number, number]} r - Range.
 * @returns {(x: number) => number} Map.
 */
function bimap(
  d: [number, number],
  r: [number, number],
): (x: number) => number {
  const n = d[1] < d[0] ? normalize(d[1], d[0]) : normalize(d[0], d[1]);
  const i = d[1] < d[0] ? interpolate(r[1], r[0]) : interpolate(r[0], r[1]);
  return (x) => i(n(x));
}

/**
 * Returns 10 to an integer power through the exponent literal.
 *
 * @function pow10
 * @param {number} x - Exponent.
 * @returns {number} Power of ten.
 */
function pow10(x: number): number {
  return Number('1e' + x);
}

/**
 * Returns the integer tick bounds and increment for an ascending interval.
 *
 * @function tickSpec
 * @param {number} start - Interval start.
 * @param {number} stop - Interval end.
 * @param {number} count - Requested tick count.
 * @returns {[number, number, number]} First index, last index and increment.
 */
function tickSpec(
  start: number,
  stop: number,
  count: number,
): [number, number, number] {
  const step = (stop - start) / Math.max(0, count);
  const power = Math.floor(Math.log10(step));
  const error = step / Math.pow(10, power);
  const factor = error >= E10 ? 10 : error >= E5 ? 5 : error >= E2 ? 2 : 1;
  let i1: number;
  let i2: number;
  let inc: number;
  if (power < 0) {
    inc = Math.pow(10, -power) / factor;
    i1 = Math.round(start * inc);
    i2 = Math.round(stop * inc);
    if (i1 / inc < start) ++i1;
    if (i2 / inc > stop) --i2;
    inc = -inc;
  } else {
    inc = Math.pow(10, power) * factor;
    i1 = Math.round(start / inc);
    i2 = Math.round(stop / inc);
    if (i1 * inc < start) ++i1;
    if (i2 * inc > stop) --i2;
  }
  const retry = [i2 < i1, 0.5 <= count, count < 2].every(Boolean);
  return retry ? tickSpec(start, stop, count * 2) : [i1, i2, inc];
}

/**
 * Returns round tick values between two bounds as d3-array `ticks` does.
 *
 * @function linearTicks
 * @param {number} start - First bound.
 * @param {number} stop - Second bound.
 * @param {number} count - Requested tick count.
 * @returns {number[]} Tick values in the order of the bounds.
 */
export function linearTicks(
  start: number,
  stop: number,
  count: number,
): number[] {
  if (!(count > 0)) return [];
  if (start === stop) return [start];
  const reverse = stop < start;
  const [i1, i2, inc] = reverse
    ? tickSpec(stop, start, count)
    : tickSpec(start, stop, count);
  if (!(i2 >= i1)) return [];
  const n = i2 - i1 + 1;
  const at = (i: number): number => {
    const k = reverse ? i2 - i : i1 + i;
    return inc < 0 ? k / -inc : k * inc;
  };
  return Array.from({ length: n }, (_, i) => at(i));
}

/**
 * Returns base-10 log ticks for an ascending positive domain as d3-scale `log().ticks` does.
 *
 * @function logTicks
 * @param {number} start - Domain start, above 0.
 * @param {number} stop - Domain end, above the start.
 * @param {number} count - Requested tick count.
 * @returns {number[]} Tick values.
 */
export function logTicks(start: number, stop: number, count: number): number[] {
  const i0 = Math.log10(start);
  const j0 = Math.log10(stop);
  if (!(j0 - i0 < count))
    return linearTicks(i0, j0, Math.min(j0 - i0, count)).map(pow10);
  const z: number[] = [];
  for (let i = Math.floor(i0); i <= Math.ceil(j0); ++i) {
    for (let k = 1; k < 10; ++k) {
      const t = i < 0 ? k / pow10(-i) : k * pow10(i);
      if (t > stop) break;
      if (t >= start) z.push(t);
    }
  }
  return z.length * 2 < count ? linearTicks(start, stop, count) : z;
}

/**
 * Returns a clamped base-10 log scale as `scaleLog().domain(d).range(r).clamp(true)`.
 *
 * @function logX
 * @param {[number, number]} domain - Positive domain.
 * @param {[number, number]} range - Output range.
 * @returns {ContinuousScale} Scale.
 */
export function logX(
  domain: [number, number],
  range: [number, number],
): ContinuousScale {
  const lo = Math.min(domain[0], domain[1]);
  const hi = Math.max(domain[0], domain[1]);
  const map = bimap([Math.log(domain[0]), Math.log(domain[1])], range);
  const scale = (v: number): number =>
    map(Math.log(Math.max(lo, Math.min(hi, v))));
  return Object.assign(scale, {
    ticks: (count: number) => logTicks(domain[0], domain[1], count),
  });
}

/**
 * Returns an unclamped linear scale as `scaleLinear().domain(d).range(r)`.
 *
 * @function linX
 * @param {[number, number]} domain - Domain.
 * @param {[number, number]} range - Output range.
 * @returns {ContinuousScale} Scale.
 */
export function linX(
  domain: [number, number],
  range: [number, number],
): ContinuousScale {
  const map = bimap(domain, range);
  const scale = (v: number): number => map(v);
  return Object.assign(scale, {
    ticks: (count: number) => linearTicks(domain[0], domain[1], count),
  });
}
