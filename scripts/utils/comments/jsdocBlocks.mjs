/**
 * @fileoverview Cuts the description and every tag of a JSDoc block to one sentence.
 *
 * @module scripts/utils/comments/jsdocBlocks
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

import { firstSentence } from './sentences.mjs';

/**
 * Tags whose text is kept whole.
 */
export const VERBATIM_TAGS = new Set(['example', 'license', 'copyright', 'preserve']);

const KNOWN_TAGS = new Set([
  'abstract', 'access', 'alias', 'async', 'augments', 'author', 'borrows', 'callback',
  'class', 'classdesc', 'component', 'const', 'constant', 'constructor', 'constructs',
  'copyright', 'default', 'defaultvalue', 'deprecated', 'description', 'desc', 'enum',
  'event', 'example', 'exports', 'extends', 'external', 'file', 'fileoverview', 'fires',
  'function', 'func', 'generator', 'global', 'hideconstructor', 'ignore', 'implements',
  'inheritdoc', 'inner', 'instance', 'interface', 'internal', 'kind', 'lends', 'license',
  'link', 'listens', 'member', 'memberof', 'method', 'mixes', 'mixin', 'module', 'name',
  'namespace', 'overload', 'override', 'overview', 'package', 'param', 'arg', 'argument',
  'private', 'prop', 'property', 'protected', 'public', 'readonly', 'remarks', 'requires',
  'return', 'returns', 'satisfies', 'see', 'since', 'static', 'summary', 'template',
  'this', 'throws', 'exception', 'todo', 'tutorial', 'type', 'typedef', 'variation',
  'version', 'yields', 'yield',
]);

const STAR_LINE = /^(\s*)\* ?(.*)$/;
const FENCE = /^\s*```/;
const PROSE_START = /^@\w+(?:\s+\{[^}]*\})?(?:\s+\[?[\w$.'"[\]=]+\]?\s+-)?\s*/;

/**
 * Reads the tag a line opens.
 *
 * @param {string} line - Line without its star
 * @param {string | null} inside - Tag the line would belong to
 * @returns {string | null} Lower-case tag name
 */
function tagOf(line, inside) {
  const match = /^@([A-Za-z]\w*)/.exec(line);
  if (!match) return null;
  const tag = match[1].toLowerCase();
  if (VERBATIM_TAGS.has(inside)) return KNOWN_TAGS.has(tag) ? tag : null;
  return /^[a-z]/.test(match[1]) ? tag : null;
}

/**
 * Splits a block into its description and its tags.
 *
 * @param {string[]} lines - Lines without their stars
 * @returns {{ tag: string | null, lines: string[] }[]} Sections in source order
 */
function splitSections(lines) {
  const sections = [];
  let current = { tag: null, lines: [] };
  let inFence = false;
  for (const line of lines) {
    if (FENCE.test(line)) inFence = !inFence;
    const tag = inFence ? null : tagOf(line, current.tag);
    if (tag) {
      sections.push(current);
      current = { tag, lines: [] };
    }
    current.lines.push(line);
  }
  sections.push(current);
  return sections;
}

/**
 * Cuts every section to its first sentence.
 *
 * @param {{ tag: string | null, lines: string[] }[]} sections - Sections of one block
 * @param {import('./sentences.mjs').SentenceOptions} options - Word budget
 * @returns {{ lines: string[], changed: boolean }} Remaining lines
 */
function cutSections(sections, options) {
  const out = [];
  let changed = false;
  sections.forEach((section, index) => {
    const last = index === sections.length - 1;
    let lines = [...section.lines];
    let trailingBlank = false;
    while (lines.length && lines[lines.length - 1].trim() === '') {
      lines.pop();
      trailingBlank = true;
    }
    if (!VERBATIM_TAGS.has(section.tag)) {
      const text = lines.join('\n');
      const from = section.tag ? (PROSE_START.exec(text)?.[0].length ?? 0) : 0;
      const cut = firstSentence(text, { ...options, from });
      if (cut !== text) {
        changed = true;
        lines = cut.split('\n');
      }
    }
    out.push(...lines);
    if (trailingBlank && !last) out.push('');
  });
  return { lines: out, changed };
}

/**
 * The block with its description and every tag cut to one sentence.
 *
 * @param {string} block - Full comment text, opener through closer
 * @param {import('./sentences.mjs').SentenceOptions} [options] - Word budget and prose start
 * @returns {string} Cut block, or the input when nothing was cut
 */
export function truncateJsdoc(block, options = {}) {
  if (!/^\/\*\*(?!\/)/.test(block) || !block.endsWith('*/')) return block;
  const eol = block.includes('\r\n') ? '\r\n' : '\n';
  const raw = block.slice(3, -2).split(/\r?\n/);
  if (raw.length === 1) {
    const text = raw[0].trim();
    const cut = firstSentence(text, options);
    return cut === text ? block : `/** ${cut} */`;
  }
  const head = raw[0];
  const tail = raw[raw.length - 1];
  const closingInline = tail.trim() !== '';
  const body = closingInline ? [...raw.slice(1, -1), tail.trimEnd()] : raw.slice(1, -1);
  const parsed = body.map((line) => {
    if (line.trim() === '') return { indent: null, text: '' };
    const match = STAR_LINE.exec(line);
    return match ? { indent: match[1], text: match[2] } : null;
  });
  if (parsed.some((line) => line === null)) return block;
  const starIndent = (parsed.find((line) => line.indent !== null) ?? { indent: ' ' }).indent;
  const headInline = head.trim() !== '';
  const content = parsed.map((line) => line.text);
  if (headInline) content.unshift(head.replace(/^\s/, '').trimEnd());
  const { lines, changed } = cutSections(splitSections(content), options);
  if (!changed || lines.length === 0) return block;
  const starred = lines.map((line) => (line === '' ? `${starIndent}*` : `${starIndent}* ${line}`));
  const out = headInline ? [`/** ${lines[0]}`, ...starred.slice(1)] : ['/**', ...starred];
  if (closingInline) out[out.length - 1] += ' */';
  else out.push(`${tail}*/`);
  return out.join(eol);
}
