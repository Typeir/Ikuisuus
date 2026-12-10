/**
 * @fileoverview Typed accessors for the attributes of a parsed MDX element.
 *
 * @module modules/labs-trees/infrastructure/elementAttrs
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { MdxElement } from './mdxElements';

/**
 * Raises an authoring error that names the element and attribute.
 *
 * @param {MdxElement} el - Element read.
 * @param {string} key - Attribute name.
 * @param {string} want - Expected kind of value.
 * @returns {never} Never returns.
 */
function fail(el: MdxElement, key: string, want: string): never {
  throw new Error(`<${el.name}> needs ${key} as ${want}`);
}

/**
 * Reads a string attribute, or the fallback when absent.
 *
 * @param {MdxElement} el - Element read.
 * @param {string} key - Attribute name.
 * @param {string} [fallback] - Value when absent.
 * @returns {string} The value.
 */
export function textAttr(el: MdxElement, key: string, fallback = ''): string {
  const v = el.attrs[key];
  if (v === undefined) return fallback;
  return typeof v === 'string' ? v : fail(el, key, 'a string');
}

/**
 * Reads a required number attribute.
 *
 * @param {MdxElement} el - Element read.
 * @param {string} key - Attribute name.
 * @returns {number} The value.
 */
export function numberAttr(el: MdxElement, key: string): number {
  const v = el.attrs[key];
  return typeof v === 'number' ? v : fail(el, key, 'a number');
}

/**
 * Reads an optional number attribute, null when absent.
 *
 * @param {MdxElement} el - Element read.
 * @param {string} key - Attribute name.
 * @returns {number | null} The value or null.
 */
export function optionalNumberAttr(el: MdxElement, key: string): number | null {
  return el.attrs[key] === undefined ? null : numberAttr(el, key);
}

/**
 * Reads a bare flag attribute.
 *
 * @param {MdxElement} el - Element read.
 * @param {string} key - Attribute name.
 * @returns {boolean} True when the flag is set.
 */
export function flagAttr(el: MdxElement, key: string): boolean {
  return el.attrs[key] === true;
}

/**
 * Reads a comma-separated list attribute.
 *
 * @param {MdxElement} el - Element read.
 * @param {string} key - Attribute name.
 * @returns {string[]} Trimmed entries, empty when absent.
 */
export function listAttr(el: MdxElement, key: string): string[] {
  return textAttr(el, key)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Reads a comma-separated list of numbers.
 *
 * @param {MdxElement} el - Element read.
 * @param {string} key - Attribute name.
 * @returns {number[]} Numbers in order.
 */
export function numberListAttr(el: MdxElement, key: string): number[] {
  return listAttr(el, key).map((s) => {
    const n = Number(s);
    return Number.isFinite(n) ? n : fail(el, key, 'numbers');
  });
}

/**
 * Reads a `name count, name count` attribute into an ordered record.
 *
 * @param {MdxElement} el - Element read.
 * @param {string} key - Attribute name.
 * @returns {Record<string, number>} Counts in source order.
 */
export function countsAttr(
  el: MdxElement,
  key: string,
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const entry of listAttr(el, key)) {
    const cut = entry.lastIndexOf(' ');
    const n = Number(entry.slice(cut + 1));
    if (cut < 1 || !Number.isFinite(n)) fail(el, key, 'name count pairs');
    out[entry.slice(0, cut)] = n;
  }
  return out;
}

/**
 * Reads a string attribute that must be one of the allowed values.
 *
 * @param {MdxElement} el - Element read.
 * @param {string} key - Attribute name.
 * @param {readonly T[]} allowed - Allowed values.
 * @returns {T} The value.
 */
export function choiceAttr<T extends string>(
  el: MdxElement,
  key: string,
  allowed: readonly T[],
): T {
  const v = textAttr(el, key);
  const hit = allowed.find((a) => a === v);
  return hit ?? fail(el, key, allowed.join(' | '));
}

/**
 * Lists the direct child elements of a name.
 *
 * @param {MdxElement} el - Parent element.
 * @param {string} name - Child element name.
 * @returns {MdxElement[]} Children in source order.
 */
export function childrenNamed(el: MdxElement, name: string): MdxElement[] {
  return el.children.filter((c) => c.name === name);
}
