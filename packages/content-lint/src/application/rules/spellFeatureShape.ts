/**
 * @fileoverview Rejects a named part of a spell that is not a `<Feature>` with its heading and its attributes.
 * @module application/rules/spellFeatureShape
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-14
 */
import type { Diagnostic, Span } from '../../domain/diagnostic.ts';
import type { Rule } from '../../domain/rule.ts';
import { findElements, ownSpans, type SourceElement } from '../../grammar/spellDocument.ts';
import { elementsOf, isSpell } from '../spellOvercasts.ts';
import { finding } from './support.ts';

/** Depth of the heading that names a `<Feature>` directly inside a spell. */
const BASE_DEPTH = 4;

/** Elements whose own headings and quoted lines are theirs to shape. */
const OWN_FORM = new Set(['Statlet']);

/** Markdown heading at the start of a line. */
const HEADING = /^(#{1,6})\s+\S/;

/** Targets written as a bold line. */
const TARGETS_LINE = /^\*\*Targets\*\*\s*:/;

/** Name written as a bold lead, with the text it names behind it on the line. */
const LEAD = /^\*\*[^*]+\.\*\*[ \t]+\S/;

/** Bold sentence alone on its line, a name when its text follows on the next line. */
const LEAD_ALONE = /^\*\*[^*]+\.\*\*\s*$/;

/** Elements whose clause may open with a bold name. */
const LEAD_FREE = new Set(['Overcast', 'Scaling']);

/** Quoted line. */
const QUOTED = /^>/;

/**
 * One line of the own text of an element.
 *
 * @interface OwnLine
 * @property {string} text - Line text
 * @property {Span} span - Range of the line
 */
interface OwnLine {
  text: string;
  span: Span;
}

/**
 * Lists the lines of an element that no child element covers.
 *
 * @param {SourceElement} element - Element to read
 * @param {string} text - File text
 * @returns {OwnLine[]} Lines in file order
 */
function ownLines(element: SourceElement, text: string): OwnLine[] {
  const lines: OwnLine[] = [];
  for (const span of ownSpans(element)) {
    let start = span.start;
    for (const line of text.slice(span.start, span.end).split('\n')) {
      lines.push({ text: line, span: { start, end: start + line.length } });
      start += line.length + 1;
    }
  }
  return lines;
}

/**
 * Checks the heading that names a `<Feature>`.
 *
 * @param {SourceElement} feature - Feature under check
 * @param {OwnLine[]} lines - Its own lines
 * @param {number} nesting - Number of `<Feature>` elements around it
 * @returns {Diagnostic[]} Findings on the name
 */
function nameFindings(feature: SourceElement, lines: OwnLine[], nesting: number): Diagnostic[] {
  const depth = BASE_DEPTH + nesting;
  const marks = '#'.repeat(depth);
  const first = lines.find((line) => line.text.trim() !== '');
  const opening = first ? HEADING.exec(first.text) : null;
  if (!first || !opening) return [finding(spellFeatureShape, feature.tagSpan, `<Feature> opens with no name; write "${marks} Name" as its first line.`)];
  const findings: Diagnostic[] = [];
  if ((opening[1] ?? '').length !== depth) findings.push(finding(spellFeatureShape, first.span, `The name of this <Feature> is a level ${(opening[1] ?? '').length} heading; write "${marks}".`));
  for (const line of lines) {
    if (line !== first && HEADING.test(line.text)) findings.push(finding(spellFeatureShape, line.span, 'Second heading in one <Feature>; a named part is its own <Feature>, nested when it belongs to this one.'));
  }
  return findings;
}

/**
 * Checks one element of a spell and the elements inside it.
 *
 * @param {SourceElement} element - Element under check
 * @param {string} text - File text
 * @param {number} nesting - Number of `<Feature>` elements around it
 * @returns {Diagnostic[]} Findings in file order
 */
function findingsIn(element: SourceElement, text: string, nesting: number): Diagnostic[] {
  if (OWN_FORM.has(element.name) || !element.closed) return [];
  const feature = element.name === 'Feature';
  const lines = ownLines(element, text);
  const findings: Diagnostic[] = feature ? nameFindings(element, lines, nesting) : [];
  let quoted = false;
  for (const [index, line] of lines.entries()) {
    if (!feature && HEADING.test(line.text)) findings.push(finding(spellFeatureShape, line.span, 'Heading outside a <Feature>; a named part of a spell is a <Feature> that opens with its name.'));
    if (!LEAD_FREE.has(element.name) && (LEAD.test(line.text) || (LEAD_ALONE.test(line.text) && (lines[index + 1]?.text ?? '').trim() !== ''))) findings.push(finding(spellFeatureShape, line.span, 'Name written as a bold lead; write the part as a <Feature> that opens with its name as a heading.'));
    if (TARGETS_LINE.test(line.text)) findings.push(finding(spellFeatureShape, line.span, 'Targets written as a line; write them as the targets attribute of the <Feature> this part is.'));
    if (QUOTED.test(line.text) && !quoted) findings.push(finding(spellFeatureShape, line.span, 'Quoted block inside the spell; write a stat block as a <Statlet> and a named part as a <Feature>.'));
    quoted = QUOTED.test(line.text);
  }
  for (const child of element.children) findings.push(...findingsIn(child, text, nesting + (feature ? 1 : 0)));
  return findings;
}

/** Rule rejecting named parts written as text. */
export const spellFeatureShape: Rule = {
  id: 'spell/feature-shape',
  severity: 'error',
  summary: 'A named part of a spell is a heading outside a `<Feature>`, a `<Feature>` with no name or a name of the wrong level, a `**Name.**` lead, a `**Targets**:` line, or a quoted block.',
  check: ({ document }) => {
    if (!isSpell(document)) return [];
    return findElements(elementsOf(document), 'Spell')
      .flatMap((spell) => findingsIn(spell, document.text, 0))
      .sort((left, right) => left.span.start - right.span.start);
  },
};
