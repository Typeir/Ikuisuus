/**
 * @fileoverview Counts the leaf differences between two page records.
 *
 * @module tests/integration/src/modules/labs-economy/parity/diff
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

/**
 * One difference between the golden and the port.
 *
 * @property {string} path - Where in the record.
 * @property {unknown} golden - Golden value.
 * @property {unknown} ours - Ported value.
 */
export interface Difference {
  path: string;
  golden: unknown;
  ours: unknown;
}

/**
 * Tells whether a value is a plain object.
 *
 * @param {unknown} v - Value.
 * @returns {boolean} True for an object that is not an array.
 */
function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/**
 * Lists every leaf difference, an array entry missing on one side counting once.
 *
 * @param {unknown} golden - Golden value.
 * @param {unknown} ours - Ported value.
 * @param {string} [at] - Path so far.
 * @returns {Difference[]} Differences.
 */
export function diff(golden: unknown, ours: unknown, at = ''): Difference[] {
  if (Array.isArray(golden) && Array.isArray(ours)) {
    const n = Math.max(golden.length, ours.length);
    const out: Difference[] = [];
    for (let i = 0; i < n; i++) {
      if (i >= golden.length || i >= ours.length)
        out.push({ path: `${at}[${i}]`, golden: golden[i], ours: ours[i] });
      else out.push(...diff(golden[i], ours[i], `${at}[${i}]`));
    }
    return out;
  }
  if (isObject(golden) && isObject(ours)) {
    const keys = new Set([...Object.keys(golden), ...Object.keys(ours)]);
    return [...keys].flatMap((k) =>
      golden[k] === undefined && ours[k] === undefined
        ? []
        : diff(golden[k], ours[k], `${at}.${k}`),
    );
  }
  return Object.is(golden, ours) ? [] : [{ path: at, golden, ours }];
}

/**
 * Splits two texts into words and reports where they first part.
 *
 * @param {string} golden - Golden text.
 * @param {string} ours - Ported text.
 * @returns {Difference[]} One difference with context, or none.
 */
export function textDiff(golden: string, ours: string): Difference[] {
  if (golden === ours) return [];
  const a = golden.split(' ');
  const b = ours.split(' ');
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return [
    {
      path: `mainText@word${i}`,
      golden: a.slice(Math.max(0, i - 8), i + 12).join(' '),
      ours: b.slice(Math.max(0, i - 8), i + 12).join(' '),
    },
  ];
}
