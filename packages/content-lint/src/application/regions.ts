/**
 * @fileoverview Paints every offset of a file with the region it sits in.
 * @module application/regions
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */
import type { Span } from '../domain/diagnostic.ts';
import type { Region } from '../domain/document.ts';

/** Region names in the order their codes are stored. */
const REGIONS: readonly Region[] = ['body', 'heading', 'attribute', 'frontmatter', 'code', 'markup'];

/**
 * A quoted attribute value found inside a JSX tag.
 *
 * @interface AttributeValue
 * @property {string} name - Attribute name
 * @property {string} value - Text between the quotes
 * @property {Span} span - Range of the text between the quotes
 */
export interface AttributeValue {
  name: string;
  value: string;
  span: Span;
}

/**
 * Region lookup for one file.
 *
 * @interface RegionMap
 * @property {(offset: number) => Region} at - Region of one offset
 * @property {readonly AttributeValue[]} attributes - Quoted attribute values in file order
 */
export interface RegionMap {
  at: (offset: number) => Region;
  attributes: readonly AttributeValue[];
}

/**
 * Finds the end of leading frontmatter.
 *
 * @param {string} text - Whole file text
 * @returns {number} Offset one past the closing fence, 0 when there is none
 */
export function frontmatterEnd(text: string): number {
  if (!/^---\r?\n/.test(text)) return 0;
  const close = /\r?\n---[ \t]*(\r?\n|$)/.exec(text.slice(3));
  return close ? 3 + close.index + close[0].length : 0;
}

/**
 * Paints fenced blocks, inline code, headings and module lines.
 *
 * @param {string} text - Whole file text
 * @param {Uint8Array} codes - Region code per offset, written in place
 * @param {number} from - Offset the body starts at
 */
function paintLines(text: string, codes: Uint8Array, from: number): void {
  let fence: string | null = null;
  let offset = from;
  for (const line of text.slice(from).split('\n')) {
    const end = offset + line.length;
    const marker = /^\s*(```+|~~~+)/.exec(line)?.[1] ?? null;
    if (fence !== null || marker !== null) {
      codes.fill(4, offset, end);
      if (fence === null) fence = marker;
      else if (marker !== null && marker.startsWith(fence.slice(0, 3))) fence = null;
    } else if (/^\s{0,3}#{1,6}\s/.test(line)) {
      codes.fill(1, offset, end);
    } else if (/^(import|export)\s/.test(line)) {
      codes.fill(5, offset, end);
    } else {
      for (const span of line.matchAll(/`[^`\n]+`/g)) codes.fill(4, offset + span.index, offset + span.index + span[0].length);
    }
    offset = end + 1;
  }
}

/**
 * Paints one JSX tag and collects its quoted attribute values.
 *
 * @param {string} text - Whole file text
 * @param {Uint8Array} codes - Region code per offset, written in place
 * @param {number} start - Offset of the opening angle bracket
 * @param {AttributeValue[]} attributes - Collector for quoted values
 * @returns {number} Offset one past the tag, or past the opener when the tag never closes
 */
function paintTag(text: string, codes: Uint8Array, start: number, attributes: AttributeValue[]): number {
  let index = start + 1;
  let depth = 0;
  while (index < text.length) {
    const char = text[index];
    if (depth === 0 && char === '>') {
      codes.fill(5, start, index + 1);
      return index + 1;
    }
    if (char === '{') depth += 1;
    else if (char === '}') depth = Math.max(0, depth - 1);
    else if (depth === 0 && (char === '"' || char === "'")) {
      const close = text.indexOf(char, index + 1);
      if (close === -1) break;
      const name = /([\w:-]+)\s*=\s*$/.exec(text.slice(start, index))?.[1] ?? '';
      attributes.push({ name, value: text.slice(index + 1, close), span: { start: index + 1, end: close } });
      index = close;
    }
    index += 1;
  }
  return start + 1;
}

/**
 * Builds the region lookup of one file.
 *
 * @param {string} text - Whole file text
 * @returns {RegionMap} Region per offset and the quoted attribute values
 */
export function mapRegions(text: string): RegionMap {
  const codes = new Uint8Array(text.length);
  const bodyStart = frontmatterEnd(text);
  codes.fill(3, 0, bodyStart);
  paintLines(text, codes, bodyStart);
  const collected: AttributeValue[] = [];
  const opener = /<\/?[A-Za-z][\w.]*/g;
  opener.lastIndex = bodyStart;
  for (let match = opener.exec(text); match !== null; match = opener.exec(text)) {
    if (codes[match.index] !== 0) continue;
    opener.lastIndex = paintTag(text, codes, match.index, collected);
  }
  const attributes = collected.filter((attribute) => codes[attribute.span.start - 1] === 5);
  for (const attribute of attributes) codes.fill(2, attribute.span.start, attribute.span.end);
  return { at: (offset) => REGIONS[codes[offset] ?? 0] ?? 'body', attributes };
}
