/**
 * @fileoverview Converts between character offsets and line and column positions.
 * @module application/positions
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */

/**
 * A zero-based line and column.
 *
 * @interface Position
 * @property {number} line - Zero-based line number
 * @property {number} character - Zero-based column in UTF-16 units
 */
export interface Position {
  line: number;
  character: number;
}

/**
 * Lists the offset each line starts at.
 *
 * @param {string} text - Whole file text
 * @returns {number[]} Start offset per line
 */
export function lineStarts(text: string): number[] {
  const starts = [0];
  for (let index = text.indexOf('\n'); index !== -1; index = text.indexOf('\n', index + 1)) starts.push(index + 1);
  return starts;
}

/**
 * Converts an offset to a position.
 *
 * @param {readonly number[]} starts - Start offset per line
 * @param {number} offset - Character offset
 * @returns {Position} Line and column of the offset
 */
export function positionAt(starts: readonly number[], offset: number): Position {
  let low = 0;
  let high = starts.length - 1;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if ((starts[middle] ?? 0) <= offset) low = middle;
    else high = middle - 1;
  }
  return { line: low, character: offset - (starts[low] ?? 0) };
}

/**
 * Converts a position to an offset.
 *
 * @param {readonly number[]} starts - Start offset per line
 * @param {Position} position - Line and column
 * @returns {number} Character offset of the position
 */
export function offsetAt(starts: readonly number[], position: Position): number {
  return (starts[Math.min(position.line, starts.length - 1)] ?? 0) + position.character;
}
