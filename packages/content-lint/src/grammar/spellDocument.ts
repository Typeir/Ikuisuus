/**
 * @fileoverview Reads the component elements of a spell file as a tree with source ranges.
 *
 * @module grammar/spellDocument
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-14
 */

/**
 * Range of a file, as offsets.
 *
 * @interface SourceSpan
 * @property {number} start - Offset of the first character
 * @property {number} end - Offset after the last character
 */
export interface SourceSpan {
  start: number;
  end: number;
}

/**
 * One component element as written.
 *
 * @interface SourceElement
 * @property {string} name - Element name
 * @property {Readonly<Record<string, string | true>>} attributes - Attributes of the opening tag; a bare flag is `true`
 * @property {SourceSpan} span - Range of the whole element, or of the opening tag when unclosed
 * @property {SourceSpan} tagSpan - Range of the opening tag
 * @property {string} body - Text between the tags
 * @property {number} bodyStart - Offset of the first body character
 * @property {boolean} inline - Whether the closing tag sits on the line of the opening tag
 * @property {boolean} closed - Whether a closing tag follows, or the tag closes itself
 * @property {SourceElement[]} children - Elements inside the body, in file order
 */
export interface SourceElement {
  name: string;
  attributes: Readonly<Record<string, string | true>>;
  span: SourceSpan;
  tagSpan: SourceSpan;
  body: string;
  bodyStart: number;
  inline: boolean;
  closed: boolean;
  children: SourceElement[];
}

/**
 * Opening tag read off the text.
 *
 * @interface OpeningTag
 * @property {string} name - Element name
 * @property {Record<string, string | true>} attributes - Attributes read
 * @property {number} end - Offset after the closing bracket
 * @property {boolean} selfClosing - Whether the tag ends in `/>`
 */
interface OpeningTag {
  name: string;
  attributes: Record<string, string | true>;
  end: number;
  selfClosing: boolean;
}

/** Name of a component element at the start of a text. */
const ELEMENT_NAME = /^[A-Z]\w*/;

/** Closing tag at the start of a text. */
const CLOSING_TAG = /^<\/([A-Z]\w*)\s*>/;

/** Attribute name at the start of a text. */
const ATTRIBUTE_NAME = /^[\w-]+/;

/** White space at the start of a text. */
const SPACE = /^\s*/;

/**
 * Finds the end of a braced attribute value.
 *
 * @param {string} text - File text
 * @param {number} open - Offset of the opening brace
 * @returns {number} Offset of the matching brace, or -1 when unbalanced
 */
function braceEnd(text: string, open: number): number {
  let depth = 0;
  for (let index = open; index < text.length; index += 1) {
    const char = text[index];
    if (char === '"' || char === "'" || char === '`') {
      const quote = text.indexOf(char, index + 1);
      if (quote === -1) return -1;
      index = quote;
    } else if (char === '{') depth += 1;
    else if (char === '}') {
      depth -= 1;
      if (depth === 0) return index;
    }
  }
  return -1;
}

/**
 * Reads one attribute value.
 *
 * @param {string} text - File text
 * @param {number} at - Offset of the first value character
 * @returns {{ value: string, end: number } | null} Value and the offset after it, null when malformed
 */
function readValue(
  text: string,
  at: number,
): { value: string; end: number } | null {
  const char = text[at];
  if (char === '"' || char === "'") {
    const close = text.indexOf(char, at + 1);
    return close === -1
      ? null
      : { value: text.slice(at + 1, close), end: close + 1 };
  }
  if (char !== '{') return null;
  const close = braceEnd(text, at);
  return close === -1
    ? null
    : { value: text.slice(at + 1, close), end: close + 1 };
}

/**
 * Reads the opening tag that starts at an offset.
 *
 * @param {string} text - File text
 * @param {number} start - Offset of the opening bracket
 * @returns {OpeningTag | null} The tag, null when the text opens none there
 */
function readOpeningTag(text: string, start: number): OpeningTag | null {
  const name = ELEMENT_NAME.exec(text.slice(start + 1, start + 65))?.[0];
  if (!name) return null;
  const attributes: Record<string, string | true> = {};
  let index = start + 1 + name.length;
  for (;;) {
    index += SPACE.exec(text.slice(index))?.[0].length ?? 0;
    if (text.startsWith('/>', index)) {
      return { name, attributes, end: index + 2, selfClosing: true };
    }
    if (text[index] === '>') {
      return { name, attributes, end: index + 1, selfClosing: false };
    }
    const key = ATTRIBUTE_NAME.exec(text.slice(index, index + 65))?.[0];
    if (!key) return null;
    index += key.length;
    const gap = SPACE.exec(text.slice(index))?.[0].length ?? 0;
    if (text[index + gap] !== '=') {
      attributes[key] = true;
      continue;
    }
    const valueAt =
      index +
      gap +
      1 +
      (SPACE.exec(text.slice(index + gap + 1))?.[0].length ?? 0);
    const read = readValue(text, valueAt);
    if (!read) return null;
    attributes[key] = read.value;
    index = read.end;
  }
}

/**
 * Marks the open elements above a depth as unclosed and hands their children to the element below.
 *
 * @param {SourceElement[]} open - Open elements, outermost first, mutated
 * @param {number} depth - Number of elements to keep open
 * @param {SourceElement[]} roots - Outermost elements, mutated
 */
function abandon(
  open: SourceElement[],
  depth: number,
  roots: SourceElement[],
): void {
  while (open.length > depth) {
    const element = open.pop();
    if (!element) return;
    const adopted = element.children;
    element.children = [];
    element.closed = false;
    element.body = '';
    element.span = element.tagSpan;
    (open[open.length - 1]?.children ?? roots).push(...adopted);
  }
}

/**
 * Reads every component element of a text.
 *
 * @param {string} text - File text
 * @returns {SourceElement[]} Outermost elements in file order
 */
export function readElements(text: string): SourceElement[] {
  const roots: SourceElement[] = [];
  const open: SourceElement[] = [];
  let index = text.indexOf('<');
  while (index !== -1) {
    const closing = CLOSING_TAG.exec(text.slice(index, index + 70));
    const tag = closing ? null : readOpeningTag(text, index);
    let next = index + 1;
    if (closing) {
      const depth = open
        .map((element) => element.name)
        .lastIndexOf(closing[1] ?? '');
      if (depth !== -1) {
        abandon(open, depth + 1, roots);
        const element = open.pop();
        if (element) {
          element.body = text.slice(element.bodyStart, index);
          element.inline = !element.body.includes('\n');
          element.span = {
            start: element.tagSpan.start,
            end: index + closing[0].length,
          };
        }
      }
      next = index + closing[0].length;
    } else if (tag) {
      const tagSpan = { start: index, end: tag.end };
      const element: SourceElement = {
        name: tag.name,
        attributes: tag.attributes,
        span: tagSpan,
        tagSpan,
        body: '',
        bodyStart: tag.end,
        inline: tag.selfClosing,
        closed: true,
        children: [],
      };
      (open[open.length - 1]?.children ?? roots).push(element);
      if (!tag.selfClosing) open.push(element);
      next = tag.end;
    }
    index = text.indexOf('<', next);
  }
  abandon(open, 0, roots);
  return roots;
}

/**
 * Finds every element of a name at any depth.
 *
 * @param {readonly SourceElement[]} elements - Elements to search
 * @param {string} name - Element name
 * @returns {SourceElement[]} Matches in file order
 */
export function findElements(
  elements: readonly SourceElement[],
  name: string,
): SourceElement[] {
  return elements.flatMap((element) => [
    ...(element.name === name ? [element] : []),
    ...findElements(element.children, name),
  ]);
}

/**
 * Lists the stretches of an element body that no child element covers.
 *
 * @param {SourceElement} element - Element to read
 * @returns {SourceSpan[]} Ranges of its own text, in file order
 */
export function ownSpans(element: SourceElement): SourceSpan[] {
  const spans: SourceSpan[] = [];
  let cursor = element.bodyStart;
  for (const child of element.children) {
    if (child.span.start > cursor) {
      spans.push({ start: cursor, end: child.span.start });
    }
    cursor = Math.max(cursor, child.span.end);
  }
  const end = element.bodyStart + element.body.length;
  if (cursor < end) spans.push({ start: cursor, end });
  return spans;
}

/**
 * Reads the level a `<Spell>` element states.
 *
 * @param {SourceElement | undefined} spell - The `<Spell>` element
 * @returns {number | null} Level, 0 for a cantrip, null when unreadable
 */
export function spellLevelOf(spell: SourceElement | undefined): number | null {
  const written = spell?.attributes.level;
  if (typeof written !== 'string') return null;
  if (/^cantrip$/i.test(written)) return 0;
  const level = Number(written);
  return written.trim() !== '' && Number.isInteger(level) ? level : null;
}
