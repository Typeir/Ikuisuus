/**
 * @fileoverview Reads the `<Overcast>` elements of a spell file.
 * @module application/spellOvercasts
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-11
 */
import type { Span } from '../domain/diagnostic.ts';
import type { ScannedDocument } from '../domain/document.ts';
import { findElements, readElements, spellLevelOf, type SourceElement } from '../grammar/spellDocument.ts';

/** One `<Overcast>` element as written. */
export type OvercastElement = SourceElement;

/**
 * A gate written as text.
 *
 * @interface WrittenGate
 * @property {Span} span - Range of the gate text
 * @property {string} [at] - Slot level gate, such as `5th+`
 * @property {string} [per] - Step gate, such as `+1`
 */
export interface WrittenGate {
  span: Span;
  at?: string;
  per?: string;
}

/** Path shape of a spell file. */
const SPELL_PATH = /\/spells\/[^/]+\.spell\.mdx$/;

/** Slot level gate, with or without the open end. */
const LEVEL_GATE = /(\d{1,2}(?:st|nd|rd|th)\+?)/;

/** Step gate. */
const STEP_GATE = /per\s*\+?(\d+)/i;

/** Bold lead that opens with a parenthesis, at the start of a line. */
const BOLD_GATE = /^[ \t>-]*\*\*(?:Overcast\s*)?((?:\([^)\n]*\)\s*)+):?/gm;

/** Gate in a `<span>` of a heading line. */
const SPAN_GATE = /^#{1,6}[^\n]*?(<span>([^<\n]*)<\/span>)/gm;

/** Bold `Overcast` lead with no gate, at the start of a line. */
const BOLD_OVERCAST = /^[ \t>-]*\*\*Overcast\b[^*\n]*\*\*:?/gm;

/**
 * Tells whether a file is a spell.
 *
 * @param {ScannedDocument} document - File under check
 * @returns {boolean} True for `…/spells/<name>.spell.mdx`
 */
export function isSpell(document: ScannedDocument): boolean {
  return SPELL_PATH.test(`/${document.path}`);
}

/** Element trees of the documents read so far. */
const TREES = new WeakMap<ScannedDocument, readonly SourceElement[]>();

/**
 * Reads the element tree of a document once.
 *
 * @param {ScannedDocument} document - File under check
 * @returns {readonly SourceElement[]} Outermost elements in file order
 */
export function elementsOf(document: ScannedDocument): readonly SourceElement[] {
  const known = TREES.get(document);
  if (known) return known;
  const read = readElements(document.text);
  TREES.set(document, read);
  return read;
}

/**
 * Reads the level of the `<Spell>` tag.
 *
 * @param {string} text - File text
 * @returns {number | null} Level, 0 for a cantrip, null when unreadable
 */
export function spellLevel(text: string): number | null {
  return spellLevelOf(findElements(readElements(text), 'Spell')[0]);
}

/**
 * Reads every `<Overcast>` element of a file.
 *
 * @param {string} text - File text
 * @returns {OvercastElement[]} Elements in file order
 */
export function readOvercasts(text: string): OvercastElement[] {
  return findElements(readElements(text), 'Overcast');
}

/**
 * Reads the gates a parenthesised text names.
 *
 * @param {string} text - Text such as `(4th+) (per +1)`
 * @returns {{ at?: string, per?: string }} Gates named, empty when none
 */
export function gatesIn(text: string): { at?: string; per?: string } {
  const at = LEVEL_GATE.exec(text)?.[1];
  const per = STEP_GATE.exec(text)?.[1];
  return { ...(at ? { at } : {}), ...(per ? { per: `+${per}` } : {}) };
}

/**
 * Finds every gate written as text in a stretch of a file.
 *
 * @param {string} text - Stretch to search
 * @param {number} offset - Offset of the stretch in the file
 * @returns {WrittenGate[]} Gates in order
 */
export function writtenGates(text: string, offset: number): WrittenGate[] {
  const gates: WrittenGate[] = [];
  for (const match of text.matchAll(BOLD_GATE)) {
    const named = gatesIn(match[1] ?? '');
    if (named.at === undefined && named.per === undefined) continue;
    gates.push({ span: { start: offset + match.index, end: offset + match.index + match[0].length }, ...named });
  }
  for (const match of text.matchAll(SPAN_GATE)) {
    const named = gatesIn(match[2] ?? '');
    if (named.at === undefined && named.per === undefined) continue;
    const start = offset + match.index + match[0].length - (match[1] ?? '').length;
    gates.push({ span: { start, end: start + (match[1] ?? '').length }, ...named });
  }
  return gates.sort((left, right) => left.span.start - right.span.start);
}

/**
 * Finds every bold `Overcast` lead in a stretch of a file.
 *
 * @param {string} text - Stretch to search
 * @param {number} offset - Offset of the stretch in the file
 * @returns {Span[]} Ranges of the leads
 */
export function boldOvercasts(text: string, offset: number): Span[] {
  return [...text.matchAll(BOLD_OVERCAST)].map((match) => ({ start: offset + match.index, end: offset + match.index + match[0].length }));
}

/**
 * Lists the stretches of a file outside every `<Overcast>` and `<Scaling>` element.
 *
 * @param {string} text - File text
 * @param {readonly OvercastElement[]} overcasts - Elements of the file
 * @returns {Span[]} Ranges between the elements
 */
export function outside(text: string, overcasts: readonly OvercastElement[]): Span[] {
  const spans: Span[] = [];
  const skipped = [...overcasts, ...findElements(readElements(text), 'Scaling')].map((element) => element.span);
  let cursor = 0;
  for (const skip of skipped.sort((left, right) => left.start - right.start)) {
    if (skip.start > cursor) spans.push({ start: cursor, end: skip.start });
    cursor = Math.max(cursor, skip.end);
  }
  if (cursor < text.length) spans.push({ start: cursor, end: text.length });
  return spans;
}
