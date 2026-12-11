/**
 * @fileoverview Rejects an Overcast gate written as text.
 * @module application/rules/spellOvercastGateInProse
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-11
 */
import type { Diagnostic } from '../../domain/diagnostic.ts';
import type { Rule } from '../../domain/rule.ts';
import { boldOvercasts, isSpell, outside, readOvercasts, writtenGates, type WrittenGate } from '../spellOvercasts.ts';
import { finding } from './support.ts';

/**
 * Writes the attributes a gate stands for.
 *
 * @param {WrittenGate} gate - Gate written as text
 * @returns {string} Attributes such as `at="4th+" per="+1"`
 */
function attributesOf(gate: WrittenGate): string {
  return [gate.at ? `at="${gate.at}"` : '', gate.per ? `per="${gate.per}"` : ''].filter(Boolean).join(' ');
}

/** Rule rejecting gates written in the body of a spell. */
export const spellOvercastGateInProse: Rule = {
  id: 'spell/overcast-gate-in-prose',
  severity: 'error',
  summary: 'An Overcast gate is written as text and not as the `at` or `per` attribute of its own `<Overcast>` element.',
  check: ({ document }) => {
    if (!isSpell(document)) return [];
    const overcasts = readOvercasts(document.text);
    const findings: Diagnostic[] = [];
    for (const overcast of overcasts) {
      for (const gate of writtenGates(overcast.body, overcast.bodyStart)) {
        findings.push(finding(spellOvercastGateInProse, gate.span, `Gate written as text; delete it and write <Overcast ${attributesOf(gate)}> around this clause alone.`));
      }
    }
    for (const span of outside(document.text, overcasts)) {
      const text = document.text.slice(span.start, span.end);
      const gates = writtenGates(text, span.start);
      for (const gate of gates) {
        findings.push(finding(spellOvercastGateInProse, gate.span, `Overcast clause outside an <Overcast> element; write <Overcast ${attributesOf(gate)}> around it.`));
      }
      for (const lead of boldOvercasts(text, span.start)) {
        if (gates.some((gate) => gate.span.start === lead.start)) continue;
        findings.push(finding(spellOvercastGateInProse, lead, 'Overcast clause outside an <Overcast> element; write an <Overcast> element with its gate around it.'));
      }
    }
    return findings.sort((left, right) => left.span.start - right.span.start);
  },
};
