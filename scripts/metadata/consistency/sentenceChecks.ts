/**
 * @fileoverview Finds near misses in one sentence of clean text.
 *
 * @module scripts/metadata/consistency/sentenceChecks
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import {
  readProse,
  type DiceValue,
  type GrammarVocabulary,
  type ProseUnit,
} from '@/lib/rules-grammar';
import { sentenceUnit } from '../golden/sentenceUnit';
import type { GoldenSentence } from '../golden/types';
import { closestTerm } from './closestTerm';
import { TEMPLATES } from './templates';
import type { CheckTerms, Finding, SentencePlace } from './types';

/** Words a sentence cannot stop on. */
const OPEN_WORD =
  '(?:the|an?|of|to|and|or|with|by|for|from|in|into|on|at|is|are|be|also|that|their|your|its|which|as|but|will|can|may)';

/** Text that breaks off after an open word or inside a shortcode. */
const BROKEN_OFF = new RegExp(
  `(?:\\b${OPEN_WORD}|\\[[%=#][^\\]]*)\\s*(?:…|\\.{3})$`,
  'i',
);

/** Last sentence of a run that stops on an open word. */
const STOPS_OPEN = new RegExp(`\\b${OPEN_WORD}$`);

/** Emphasis mark the page prints as text. */
const LITERAL_MARK = /\*\*/;

/** Verb that makes the dice after it damage. */
const DAMAGE_VERB = /\b(?:halving|taking|takes?|deals?|dealing)\s+$/i;

/** Sentence that takes its damage type from another one. */
const OTHER_TYPE = /\b(?:types?|instead|same)\b/i;

/** Text after dice that count something else, such as `turns`. */
const COUNTED = /^\s+(?!damage\b|and\b|or\b|on\b|at\b|to\b|when\b|if\b|each\b|per\b|for\b|as\b|plus\b)\p{L}/u;

/** Sentence that lets the player choose the type of the damage before it. */
const TYPE_CHOICE = /^Choose\b/;

/** Words the templates turn on. */
const TEMPLATE_WORDS = [
  'save',
  'saves',
  'against',
  'halving',
  'taking',
  'failing',
  'saving',
  'targets',
  'bonus',
  'penalty',
  'chance',
];

/** English words one edit from a template word. */
const ORDINARY_WORDS = new Set(
  (
    'have gave cave wave safe same sale sage pave rave saver saved shave slave caves waves paves raves ' +
    'having paving waving raving sawing saying shaving taking taming talking tasking baking making raking waking ' +
    'falling filing sailing feeling fading halting halved target change chances chancel chanced bonds'
  ).split(' '),
);

/** Three capitals after `save`, where an attribute stands. */
const SAVE_STAT = /\bsaves? ([A-Z]{3})\b/;

/** One word with its place. */
const WORD = /\p{L}+/gu;

/**
 * Damage types a text names.
 *
 * @param {string} text - Text
 * @param {readonly string[]} types - Damage types
 * @returns {boolean} Whether it names one
 */
function namesType(text: string, types: readonly string[]): boolean {
  const words = new Set(text.toLowerCase().match(WORD));
  return types.some((type) => words.has(type));
}

/**
 * Finds damage dice without a type.
 *
 * @param {ProseUnit} unit - Sentence
 * @param {GrammarVocabulary} vocabulary - Terms
 * @returns {DiceValue | null} The dice, or null when none is wrong
 */
function typelessDice(
  unit: ProseUnit,
  { damageTypes }: GrammarVocabulary,
): DiceValue | null {
  const dice = unit.atoms.flatMap((atom) =>
    atom.kind === 'dice' ? [atom] : [],
  );
  const typed = dice.some(({ dice: { damageType } }) =>
    namesType(damageType ?? '', damageTypes),
  );
  if (typed || namesType(unit.text, damageTypes)) return null;
  if (OTHER_TYPE.test(unit.text)) return null;
  const found = dice.find(
    ({ start, end }) =>
      DAMAGE_VERB.test(unit.text.slice(0, start)) &&
      !COUNTED.test(unit.text.slice(end)),
  );
  return found?.dice ?? null;
}

/**
 * Whether a save ends in a participle, the one outcome any word in -ing or -ed gives.
 *
 * @param {NonNullable<GoldenSentence['clause']>} clause - Clause
 * @returns {boolean} True for such a save
 */
function endsInParticiple(
  clause: NonNullable<GoldenSentence['clause']>,
): boolean {
  return clause.rule === 'save' && clause.outcome?.kind === 'participle';
}

/**
 * Finds a word that keeps the sentence from its template.
 *
 * @param {ProseUnit} unit - Sentence
 * @param {GoldenSentence['clause']} clause - Its clause, when it has one
 * @param {GrammarVocabulary} vocabulary - Terms
 * @returns {Omit<Finding, 'line'> | null} Typo, or null when there is none
 */
function typo(
  unit: ProseUnit,
  clause: GoldenSentence['clause'],
  vocabulary: GrammarVocabulary,
): Omit<Finding, 'line'> | null {
  if (clause && !endsInParticiple(clause)) return null;
  const stat = unit.text.match(SAVE_STAT)?.[1];
  if (stat && !Object.hasOwn(vocabulary.stats, stat.toLowerCase())) {
    return {
      miss: 'typo',
      pattern: TEMPLATES.save,
      reason: `"${stat}" is not an attribute`,
    };
  }
  const known = [...TEMPLATE_WORDS, ...Object.keys(vocabulary.stats)];
  for (const match of unit.text.matchAll(WORD)) {
    const word = match[0];
    const inAtom = unit.atoms.some(
      ({ start, end }) => match.index >= start && match.index < end,
    );
    const near =
      inAtom || ORDINARY_WORDS.has(word.toLowerCase())
        ? null
        : closestTerm(word.toLowerCase(), known);
    if (!near) continue;
    const shift = near.length - word.length;
    const text = `${unit.text.slice(0, match.index)}${near}${unit.text.slice(match.index + word.length)}`;
    const atoms = unit.atoms.map((atom) =>
      atom.start > match.index
        ? { ...atom, start: atom.start + shift, end: atom.end + shift }
        : atom,
    );
    const [read] = readProse({ text, atoms }, vocabulary);
    if (read?.clause && !(clause && endsInParticiple(read.clause))) {
      return {
        miss: 'typo',
        pattern: TEMPLATES[read.clause.rule],
        reason: `with "${near}" in place of "${word}" the sentence fits the pattern`,
      };
    }
  }
  return null;
}

/**
 * Checks one sentence.
 *
 * @param {GoldenSentence} sentence - Sentence
 * @param {SentencePlace} place - Where it stands
 * @param {CheckTerms} terms - Known terms
 * @returns {Finding[]} Findings
 */
export function checkSentence(
  sentence: GoldenSentence,
  { last, table, next = '' }: SentencePlace,
  terms: CheckTerms,
): Finding[] {
  const { line, text, clause } = sentence;
  const unit = sentenceUnit(sentence);
  const findings: Array<Omit<Finding, 'line'>> = [];
  const broken = !table && !/^\p{Ll}/u.test(next) && BROKEN_OFF.test(text);
  if (broken || (last && STOPS_OPEN.test(text))) {
    findings.push({
      miss: 'cut-off',
      pattern: 'a sentence with an end',
      reason: `the text stops at "${text.slice(-24).trim()}"`,
    });
  }
  if (LITERAL_MARK.test(text)) {
    findings.push({
      miss: 'unclosed',
      pattern: '**{text}**',
      reason: 'the page prints "**"; a blank stands inside the marks or one mark is missing',
    });
  }
  const dice = typelessDice(unit, terms);
  if (dice && !(TYPE_CHOICE.test(next) && namesType(next, terms.damageTypes))) {
    findings.push({
      miss: 'typeless-damage',
      pattern: `[% ${dice.dice} {damage type} %]`,
      reason: `neither the dice ${dice.dice} nor the sentence names a damage type`,
    });
  }
  for (const [, word] of text.matchAll(/(\p{L}+) damage\b/gu)) {
    const near = closestTerm(word.toLowerCase(), terms.damageTypes);
    if (near) {
      findings.push({
        miss: 'damage-type',
        pattern: `${near} damage`,
        reason: `damage type "${word}" is not known; "${near}" is`,
      });
    }
  }
  const wrong = typo(unit, clause, terms);
  if (wrong) findings.push(wrong);
  return findings.map((found) => ({ ...found, line }));
}
