/**
 * @fileoverview Named tick formats that MDX chart props select.
 *
 * @module modules/labs-economy/domain/lib/format
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { axisCoin, num } from './money';

/**
 * Formats one axis value.
 *
 * @typedef {(v: number) => string} Formatter
 */
export type Formatter = (v: number) => string;

/**
 * Formatter of each format name.
 *
 * @type {Readonly<Record<string, Formatter>>}
 */
const FORMATS: Readonly<Record<string, Formatter>> = {
  coin: axisCoin,
  num0: (v) => num(v, 0),
  num1: (v) => num(v, 1),
  num2: (v) => num(v, 2),
  sp: (v) => `${v} sp`,
  h: (v) => `${v} h`,
};

/**
 * Returns the formatter of a format name with optional fixed names for some values.
 *
 * @param {string | undefined} name - Format name, or undefined for none.
 * @param {Record<string, string>} [names] - Fixed labels by value.
 * @returns {Formatter | undefined} Formatter, or undefined when no format is named.
 */
export function formatter(
  name: string | undefined,
  names?: Record<string, string>,
): Formatter | undefined {
  if (name === undefined) return undefined;
  const base = FORMATS[name] ?? String;
  if (!names) return base;
  return (v) => names[String(v)] ?? base(v);
}

/**
 * Returns the formatter of a format name, or `String` when none is named.
 *
 * @param {string | undefined} name - Format name.
 * @param {Record<string, string>} [names] - Fixed labels by value.
 * @returns {Formatter} Formatter.
 */
export function formatOr(
  name: string | undefined,
  names?: Record<string, string>,
): Formatter {
  return formatter(name, names) ?? String;
}
