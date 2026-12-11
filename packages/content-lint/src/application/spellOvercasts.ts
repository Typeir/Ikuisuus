/**
 * @fileoverview Reads the `<Overcast>` elements of a spell file.
 * @module application/spellOvercasts
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-11
 */
import type { Span } from '../domain/diagnostic.ts';
import type { ScannedDocument } from '../domain/document.ts';

/**
 * One `<Overcast>` element as written.
 *
 * @interface OvercastElement
 * @property {Span} span - Range of the whole element, or of the opening tag when unclosed
 * @property {Span} tagSpan - Range of the opening tag
 * @property {Readonly<Record<string, string | true>>} attributes - Attributes of the opening tag; a bare flag is `true`
 * @property {string} body - Text between the tags
 * @property {number} bodyStart - Offset of the first body character
 * @property {boolean} inline - Whether the closing tag sits on the line of the opening tag
 * @property {boolean} closed - Whether a closing tag follows
 */
export interface OvercastElement {
  span: Span;
  tagSpan: Span;
  attributes: Readonly<Record<string, string | true>>;
  body: string;
  bodyStart: number;
  inline: boolean;
  closed: boolean;
}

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

/** Opening `<Overcast>` tag. */
const OPENING = /<Overcast\b([^>]*)>/g;

/** Whole `<Scaling>` element, the cantrip counterpart. */
const SCALING = /<Scaling\b[^>]*>[\s\S]*?<\/Scaling>/g;

/** Closing `</Overcast>` tag. */
const CLOSING = '</Overcast>';

/** One attribute of a tag. */
const ATTRIBUTE = /([\w-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|\{([^}]*)\}))?/g;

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

/**
 * Reads the attributes of a tag.
 *
 * @param {string} text - Text between the tag name and the closing bracket
 * @returns {Record<string, string | true>} Attributes; a bare flag is `true`
 */
export function readAttributes(text: string): Record<string, string | true> {
  const attributes: Record<string, string | true> = {};
  for (const match of text.matchAll(ATTRIBUTE)) attributes[match[1] ?? ''] = match[2] ?? match[3] ?? match[4] ?? true;
  return attributes;
}

/**
 * Reads the level of the `<Spell>` tag.
 *
 * @param {string} text - File text
 * @returns {number | null} Level, 0 for a cantrip, null when unreadable
 */
export function spellLevel(text: string): number | null {
  const tag = /<Spell\b[^>]*?\blevel\s*=\s*["']([^"']*)["']/.exec(text);
  if (!tag) return null;
  if (/^cantrip$/i.test(tag[1] ?? '')) return 0;
  const level = Number(tag[1]);
  return Number.isInteger(level) ? level : null;
}

/**
 * Reads every `<Overcast>` element of a file.
 *
 * @param {string} text - File text
 * @returns {OvercastElement[]} Elements in file order
 */
export function readOvercasts(text: string): OvercastElement[] {
  return [...text.matchAll(OPENING)].map((match) => {
    const start = match.index;
    const bodyStart = start + match[0].length;
    const close = text.indexOf(CLOSING, bodyStart);
    const tagSpan = { start, end: bodyStart };
    const attributes = readAttributes(match[1] ?? '');
    if (close === -1) return { span: tagSpan, tagSpan, attributes, body: '', bodyStart, inline: false, closed: false };
    const body = text.slice(bodyStart, close);
    return { span: { start, end: close + CLOSING.length }, tagSpan, attributes, body, bodyStart, inline: !body.includes('\n'), closed: true };
  });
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
  const skipped = [...overcasts.map((overcast) => overcast.span), ...[...text.matchAll(SCALING)].map((match) => ({ start: match.index, end: match.index + match[0].length }))];
  let cursor = 0;
  for (const skip of skipped.sort((left, right) => left.start - right.start)) {
    if (skip.start > cursor) spans.push({ start: cursor, end: skip.start });
    cursor = Math.max(cursor, skip.end);
  }
  if (cursor < text.length) spans.push({ start: cursor, end: text.length });
  return spans;
}
