/**
 * @fileoverview Tests the cutting of one JSDoc block.
 *
 * @module tests/unit/scripts/utils/comments/jsdocBlocks.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

import { describe, expect, it } from 'vitest';
import { truncateJsdoc } from '../../../../../scripts/utils/comments/jsdocBlocks.mjs';

const MONSTER = `/**
 * Header slots of a monster. The six ability scores are written as scores
 * alone; the card derives each modifier, so no sheet hand-maintains a number
 * arithmetic already knows. \`tierBonus\` derives from \`lethality\` on the same
 * principle and is written only where a sheet overrides it. \`saveDc\` is the
 * one fixed DC a sheet's effects share, and it is a number: a DC that is a
 * formula belongs in the prose of the block that uses it.
 */`;

describe('truncateJsdoc', () => {
  it('cuts a description to its first sentence', () => {
    expect(truncateJsdoc(MONSTER)).toBe(`/**
 * Header slots of a monster.
 */`);
  });

  it('cuts every tag and keeps the blank line before the tags', () => {
    const block = `/**
 * Cells of a markdown table row. Trims each one.
 *
 * @param {string} line - Table row. Leading pipe optional.
 * @param {number} [limit] - Max cells
 * @returns {string[]} Trimmed cells. Empty for a blank row.
 */`;
    expect(truncateJsdoc(block)).toBe(`/**
 * Cells of a markdown table row.
 *
 * @param {string} line - Table row.
 * @param {number} [limit] - Max cells
 * @returns {string[]} Trimmed cells.
 */`);
  });

  it('leaves @example whole, including decorators and lists inside it', () => {
    const block = `/**
 * Registers an entity. Called once.
 *
 * @example
 * \`\`\`ts
 * @Entity({ name: 'x' })
 * class X {}
 * \`\`\`
 * 1. First. Second.
 * @param {string} name - Name. Unique.
 */`;
    expect(truncateJsdoc(block)).toBe(`/**
 * Registers an entity.
 *
 * @example
 * \`\`\`ts
 * @Entity({ name: 'x' })
 * class X {}
 * \`\`\`
 * 1. First. Second.
 * @param {string} name - Name.
 */`);
  });

  it('cuts a @description at its colon, taking the list under it', () => {
    const list = `/**
 * Parses casting time.
 *
 * @description Priority, first match wins:
 * 1. Minor Action
 * 2. action
 */`;
    expect(truncateJsdoc(list)).toBe(`/**
 * Parses casting time.
 *
 * @description Priority, first match wins
 */`);
  });

  it('keeps a one-sentence block untouched', () => {
    const heading = `/**
 * @fileoverview Tests for the helpers.
 * @description Tag printing, each pinned by the shapes the corpus writes.
 *
 * @module tests/unit/x.test
 * @version 0.1.0
 * @since 2026-09-05
 */`;
    expect(truncateJsdoc(heading)).toBe(heading);
  });

  it('drops blank lines inside a cut description', () => {
    const block = `/**
 * First. Second.
 *
 * Third paragraph.
 *
 * @returns {number} N
 */`;
    expect(truncateJsdoc(block)).toBe(`/**
 * First.
 *
 * @returns {number} N
 */`);
  });

  it('handles single-line, inline-head and inline-closing shapes', () => {
    expect(truncateJsdoc('/** Foo. Bar. */')).toBe('/** Foo. */');
    expect(truncateJsdoc('/** @type {Foo} */')).toBe('/** @type {Foo} */');
    expect(truncateJsdoc('/**/')).toBe('/**/');
    expect(truncateJsdoc('/** Foo. Bar\n * baz. */')).toBe('/** Foo. */');
    expect(truncateJsdoc('/**\n   * Foo. Bar. */')).toBe('/**\n   * Foo. */');
  });

  it('keeps indentation and CRLF line endings', () => {
    const block = '/**\r\n     * Foo. Bar.\r\n     * @param {string} a - A. B.\r\n     */';
    expect(truncateJsdoc(block)).toBe(
      '/**\r\n     * Foo.\r\n     * @param {string} a - A.\r\n     */',
    );
  });

  it('counts the word budget from the prose, not the tag boilerplate', () => {
    const block = `/**
 * @param {string} line - One two three four five, six
 */`;
    expect(truncateJsdoc(block, { words: 8 })).toBe(block);
    expect(truncateJsdoc(block, { words: 5 })).toBe(`/**
 * @param {string} line - One two three four five
 */`);
  });

  it('cuts a description that buys a second clause with a colon', () => {
    const block = `/**
 * Cleans text for atomic plaintext fields: strips markdown and link syntax.
 *
 * @description The block is a hover, not text: a reader sees only its display
 * text, so an atomic field would show markup the page never shows.
 */`;
    expect(truncateJsdoc(block)).toBe(`/**
 * Cleans text for atomic plaintext fields
 *
 * @description The block is a hover, not text
 */`);
  });

  it('returns a block it cannot parse unchanged', () => {
    const odd = '/**\nFoo. Bar.\n*/';
    expect(truncateJsdoc(odd)).toBe(odd);
  });

  it('leaves a license whole', () => {
    const block = `/**
 * @license MIT. Copyright Typeir. All of this stays.
 */`;
    expect(truncateJsdoc(block)).toBe(block);
  });
});
