/**
 * @fileoverview Knob and filter transitions of the labs spell-tier screen.
 *
 * @module modules/labs-trees/domain/spells/knobs
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { SpellKnobs, SpellPlace, SpellShow, SpellSort } from './model';

/**
 * Numeric knobs that keep their old value on empty or zero input.
 *
 * @typedef {'acc' | 'upt' | 'swings'} NumericKnob
 */
export type NumericKnob = 'acc' | 'upt' | 'swings';

/**
 * Lowest base casts.
 *
 * @constant BASE_MIN
 * @type {number}
 */
const BASE_MIN = 1;

/**
 * Highest base casts.
 *
 * @constant BASE_MAX
 * @type {number}
 */
const BASE_MAX = 9;

/**
 * Base casts used for empty, zero or unparsable input.
 *
 * @constant BASE_FALLBACK
 * @type {number}
 */
const BASE_FALLBACK = 3;

/**
 * Parses a segment button value, `true` and `false` to booleans.
 *
 * @function parseSegmentValue
 * @param {string} v - Button value.
 * @returns {string | boolean} Parsed value.
 */
export function parseSegmentValue(v: string): string | boolean {
  return v === 'true' ? true : v === 'false' ? false : v;
}

/**
 * Sets the placement mode.
 *
 * @function setPlace
 * @param {SpellKnobs} st - Knobs.
 * @param {SpellPlace} place - Placement mode.
 * @returns {SpellKnobs} New knobs.
 */
export function setPlace(st: SpellKnobs, place: SpellPlace): SpellKnobs {
  return { ...st, place };
}

/**
 * Sets whether the side-effect check applies.
 *
 * @function setSide
 * @param {SpellKnobs} st - Knobs.
 * @param {boolean} side - True to apply the check.
 * @returns {SpellKnobs} New knobs.
 */
export function setSide(st: SpellKnobs, side: boolean): SpellKnobs {
  return { ...st, side };
}

/**
 * Sets the row filter.
 *
 * @function setShow
 * @param {SpellKnobs} st - Knobs.
 * @param {SpellShow} show - Row filter.
 * @returns {SpellKnobs} New knobs.
 */
export function setShow(st: SpellKnobs, show: SpellShow): SpellKnobs {
  return { ...st, show };
}

/**
 * Toggles the tag filter, clearing it when the tag is already set.
 *
 * @function toggleTag
 * @param {SpellKnobs} st - Knobs.
 * @param {string} tag - Migration tag.
 * @returns {SpellKnobs} New knobs.
 */
export function toggleTag(st: SpellKnobs, tag: string): SpellKnobs {
  return { ...st, tag: st.tag === tag ? '' : tag };
}

/**
 * Sets a numeric knob from input text, keeping the old value when it parses to 0 or NaN.
 *
 * @function setKnob
 * @param {SpellKnobs} st - Knobs.
 * @param {NumericKnob} key - Knob.
 * @param {string} raw - Input text.
 * @returns {SpellKnobs} New knobs, unclamped.
 */
export function setKnob(
  st: SpellKnobs,
  key: NumericKnob,
  raw: string,
): SpellKnobs {
  return { ...st, [key]: +raw || st[key] };
}

/**
 * Sets the base casts from input text, clamped to 1 to 9 with 3 for 0 or NaN.
 *
 * @function setBase
 * @param {SpellKnobs} st - Knobs.
 * @param {string} raw - Input text.
 * @returns {SpellKnobs} New knobs.
 */
export function setBase(st: SpellKnobs, raw: string): SpellKnobs {
  return {
    ...st,
    base: Math.max(BASE_MIN, Math.min(BASE_MAX, +raw || BASE_FALLBACK)),
  };
}

/**
 * Sets the list filter, empty for every list.
 *
 * @function setList
 * @param {SpellKnobs} st - Knobs.
 * @param {string} raw - Select value.
 * @returns {SpellKnobs} New knobs.
 */
export function setList(st: SpellKnobs, raw: string): SpellKnobs {
  return { ...st, list: raw || '' };
}

/**
 * Sets the role filter, empty for every role.
 *
 * @function setRole
 * @param {SpellKnobs} st - Knobs.
 * @param {string} raw - Select value.
 * @returns {SpellKnobs} New knobs.
 */
export function setRole(st: SpellKnobs, raw: string): SpellKnobs {
  return { ...st, role: raw || '' };
}

/**
 * Sets the sort order, `level` for an empty value.
 *
 * @function setSort
 * @param {SpellKnobs} st - Knobs.
 * @param {SpellSort | ''} raw - Select value.
 * @returns {SpellKnobs} New knobs.
 */
export function setSort(st: SpellKnobs, raw: SpellSort | ''): SpellKnobs {
  return { ...st, sort: raw || 'level' };
}

/**
 * Sets the name search.
 *
 * @function setQuery
 * @param {SpellKnobs} st - Knobs.
 * @param {string} q - Search text.
 * @returns {SpellKnobs} New knobs.
 */
export function setQuery(st: SpellKnobs, q: string): SpellKnobs {
  return { ...st, q };
}
