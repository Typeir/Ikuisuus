/**
 * @fileoverview Rejects an `<Overcast>` element with a missing, unknown or malformed gate attribute.
 * @module application/rules/spellOvercastAttributes
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-11
 */
import type { Diagnostic } from '../../domain/diagnostic.ts';
import type { Rule } from '../../domain/rule.ts';
import { findElements, spellLevelOf } from '../../grammar/spellDocument.ts';
import { elementsOf, isSpell, type OvercastElement } from '../spellOvercasts.ts';
import { finding } from './support.ts';

/** Attributes an `<Overcast>` element takes. */
const KNOWN = ['at', 'per'];

/** Highest spell level. */
const MAX_LEVEL = 12;

/** Slot level gate, with or without the open end. */
const AT = /^(\d{1,2})(st|nd|rd|th)(\+?)$/;

/** Step gate. */
const PER = /^\+[1-9]$/;

/**
 * Ordinal suffix of a whole number.
 *
 * @param {number} value - Number
 * @returns {string} `st`, `nd`, `rd` or `th`
 */
function suffixOf(value: number): string {
  const rest = value % 100;
  if (rest >= 11 && rest <= 13) return 'th';
  return { 1: 'st', 2: 'nd', 3: 'rd' }[value % 10] ?? 'th';
}

/**
 * States what is wrong with an `at` value.
 *
 * @param {string | true} value - Attribute value
 * @param {number | null} level - Level of the spell, null when unreadable
 * @returns {string | null} Defect, null when the value is sound
 */
function atDefect(value: string | true, level: number | null): string | null {
  const match = typeof value === 'string' ? AT.exec(value) : null;
  if (!match) return `at=${JSON.stringify(value)} is not a slot level such as "5th+" or "9th".`;
  const gate = Number(match[1]);
  if (match[2] !== suffixOf(gate)) return `at="${String(value)}" has the wrong ordinal; write "${gate}${suffixOf(gate)}${match[3] ?? ''}".`;
  if (gate > MAX_LEVEL) return `at="${String(value)}" is above slot level ${MAX_LEVEL}.`;
  if (gate === MAX_LEVEL && match[3] === '+') return `at="${String(value)}" has no level above it; write "${gate}${suffixOf(gate)}".`;
  if (level !== null && gate <= level) return `at="${String(value)}" does not sit above the level of the spell, ${level}.`;
  return null;
}

/**
 * Lists the attribute defects of one element.
 *
 * @param {OvercastElement} overcast - Element under check
 * @param {number | null} level - Level of the spell, null when unreadable
 * @returns {string[]} Defects, empty when the element is sound
 */
function defectsOf(overcast: OvercastElement, level: number | null): string[] {
  const defects: string[] = [];
  const { at, per } = overcast.attributes;
  for (const name of Object.keys(overcast.attributes)) {
    if (!KNOWN.includes(name)) defects.push(`<Overcast> takes no "${name}" attribute; it takes "at" and "per".`);
  }
  if (at === undefined && per === undefined) defects.push('<Overcast> states no gate; write at="Nth+" for a slot level, per="+N" for a step, or both.');
  if (at !== undefined) {
    const defect = atDefect(at, level);
    if (defect) defects.push(defect);
  }
  if (per !== undefined && !(typeof per === 'string' && PER.test(per))) defects.push(`per=${JSON.stringify(per)} is not a step such as "+1".`);
  return defects;
}

/** Rule rejecting missing, unknown and malformed gate attributes. */
export const spellOvercastAttributes: Rule = {
  id: 'spell/overcast-attributes',
  severity: 'error',
  summary: 'An `<Overcast>` element has no gate, an unknown attribute, or an `at` or `per` value the grammar rejects.',
  check: ({ document }) => {
    if (!isSpell(document)) return [];
    const tree = elementsOf(document);
    const level = spellLevelOf(findElements(tree, 'Spell')[0]);
    const findings: Diagnostic[] = [];
    const legacy = /<Spell\b[^>]*?\b(overcast\s*=)/.exec(document.text);
    if (legacy) {
      const start = legacy.index + legacy[0].length - (legacy[1] ?? '').length;
      findings.push(finding(spellOvercastAttributes, { start, end: start + (legacy[1] ?? '').length }, '<Spell> carries an "overcast" attribute; write an <Overcast> element with its gate.'));
    }
    for (const overcast of findElements(tree, 'Overcast')) {
      for (const defect of defectsOf(overcast, level)) findings.push(finding(spellOvercastAttributes, overcast.tagSpan, defect));
    }
    return findings;
  },
};
