/**
 * @fileoverview Reads the boons of a bloodline from its golden record.
 *
 * @module scripts/metadata/bloodlineBoons
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import type { SharedData } from '.';
import { BOON, BOON_MECHANICS } from './bloodlinePatterns';
import { boonTags, normalizeForTagging } from './bloodlineTags';
import type { GoldenBlock, GoldenHeading } from './golden/types';
import { proseView, type ProseView } from './golden/views';
import { clean, plain } from './textUtils';

/**
 * Parsed boon heading metadata.
 *
 * @property {string} name - Boon name
 * @property {string} bpLabel - Raw cost label
 */
interface ParsedBoonHeading {
  name: string;
  bpLabel: string;
}

/**
 * A selectable option within a variable-cost boon, parsed from the boon's
 * Cost-column table or its nested option headings.
 *
 * @property {string} name - Option display name
 * @property {number} bpValue - BP cost of this specific option
 * @property {string} [effect] - Short effect summary from the non-name/non-cost columns
 * @property {string[]} [tags] - Aspects of this option alone, from its own row or heading body
 * @property {string} [anchor] - Anchor slug of the option name
 */
export interface BoonSubOption {
  name: string;
  bpValue: number;
  effect?: string;
  tags?: string[];
  anchor?: string;
}

/**
 * Parsed boon metadata payload.
 *
 * @property {string} name - Boon display name
 * @property {string} bpLabel - Raw BP cost label
 * @property {number} [bpValue] - Numeric BP value when deterministic; suppressed for variable-cost parents
 * @property {BoonSubOption[]} [subOptions] - Selectable options for a variable-cost boon
 * @property {'choose-one' | 'pick-any'} [subOptionMode] - Selection mode for the sub-options
 * @property {number} sortOrder - Stable zero-based order in section
 * @property {number} startLine - 1-indexed start line of the boon heading block in the source MDX
 * @property {number} endLine - 1-indexed last line of the boon content block in the source MDX
 * @property {string[]} tags - Derived boon gameplay tags
 * @property {string} [anchor] - Anchor slug of the boon heading
 * @property {string} [parentName] - For an option of a variable-cost boon written as its own heading
 */
export interface ParsedBoon {
  name: string;
  bpLabel: string;
  bpValue?: number;
  subOptions?: BoonSubOption[];
  subOptionMode?: 'choose-one' | 'pick-any';
  sortOrder: number;
  startLine: number;
  endLine: number;
  tags: string[];
  parentName?: string;
  anchor?: string;
}

/**
 * One boon heading and the text up to the next.
 *
 * @property {ParsedBoonHeading} heading - Name and cost
 * @property {number} depth - Components around the heading
 * @property {number} startLine - Line of the heading
 * @property {number} endLine - Last line with text
 * @property {string[]} lines - Lines after the heading
 * @property {ProseView} view - Text for the tags
 */
interface BoonEntry {
  heading: ParsedBoonHeading;
  depth: number;
  startLine: number;
  endLine: number;
  lines: string[];
  view: ProseView;
}

/**
 * Splits a pipe-delimited markdown table row into cell values.
 *
 * @param {string} row - Pipe-delimited table row
 * @returns {string[]} Trimmed cell values
 */
function parseTableRow(row: string): string[] {
  return row
    .split('|')
    .slice(1, -1)
    .map((cell) => cell.trim());
}

/**
 * Reads the name and the cost of a boon heading.
 *
 * @param {GoldenHeading} heading - Heading
 * @returns {ParsedBoonHeading | null} Name and cost, or null when the heading names no boon
 */
function parseBoonHeading(heading: GoldenHeading): ParsedBoonHeading | null {
  if (heading.depth < 5) return null;
  if (heading.aside) {
    return {
      name: plain(normalizeForTagging(heading.text)),
      bpLabel: clean(normalizeForTagging(heading.aside)),
    };
  }
  const normalized = plain(normalizeForTagging(heading.text));
  const inlineCost = normalized.match(BOON.inlineCost);
  if (inlineCost) {
    return { name: plain(inlineCost[1]), bpLabel: clean(inlineCost[2]) };
  }
  return BOON_MECHANICS.variableCost.test(normalized)
    ? { name: normalized, bpLabel: 'Variable' }
    : null;
}

/**
 * Parses deterministic BP value from a label.
 *
 * @param {string} bpLabel - Raw cost label
 * @returns {number | undefined} Parsed numeric value when present
 */
function parseBpValue(bpLabel: string): number | undefined {
  const match = bpLabel.match(BOON.bpValue);
  if (!match) {
    return undefined;
  }
  return Number.parseInt(match[1], 10);
}

/**
 * Extracts a Cost-column option table from a boon body block.
 *
 * @param {string[]} blockLines - Raw lines of the boon body (between headings)
 * @returns {BoonSubOption[]} Parsed sub-options, or `[]` when there is no cost table
 */
function parseCostTable(
  blockLines: string[],
  sharedData: SharedData,
): BoonSubOption[] {
  const isSeparatorRow = (cells: string[]): boolean =>
    cells.length > 0 && cells.every((cell) => /^:?-+:?$/.test(cell.trim()));

  for (let i = 0; i < blockLines.length - 1; i++) {
    const headerLine = blockLines[i].trim();
    if (!headerLine.startsWith('|')) {
      continue;
    }

    const header = parseTableRow(headerLine);
    const costIdx = header.findIndex((cell) => /^cost$/i.test(cell));
    if (costIdx === -1) {
      continue;
    }
    if (!isSeparatorRow(parseTableRow(blockLines[i + 1].trim()))) {
      continue;
    }

    const optionIdx = header.findIndex((cell) => /^option$/i.test(cell));
    const nameIdx = optionIdx === -1 ? 0 : optionIdx;
    const subOptions: BoonSubOption[] = [];

    for (let r = i + 2; r < blockLines.length; r++) {
      const rowLine = blockLines[r].trim();
      if (!rowLine.startsWith('|')) {
        break;
      }
      const cells = parseTableRow(rowLine);
      if (isSeparatorRow(cells)) {
        continue;
      }
      const name = plain(cells[nameIdx]?.trim() ?? '');
      const bpValue = Number.parseInt(cells[costIdx]?.trim() ?? '', 10);
      if (!name || Number.isNaN(bpValue)) {
        continue;
      }
      const effect =
        cells
          .filter((_, index) => index !== nameIdx && index !== costIdx)
          .map((cell) => cell.trim())
          .filter(Boolean)
          .join(' — ') || undefined;
      const tags = boonTags(
        name,
        `${bpValue} BP`,
        { text: effect ?? '', loose: effect ?? '', stated: [] },
        sharedData,
      );
      subOptions.push({ name, bpValue, effect, tags });
    }

    return subOptions;
  }

  return [];
}

/**
 * Lists the headings of a page with the number of components around them.
 *
 * @param {readonly GoldenBlock[]} blocks - Blocks
 * @param {number} [depth] - Components around the blocks
 * @returns {Array<{ heading: GoldenHeading; depth: number }>} Headings in source order
 */
function headingsOf(
  blocks: readonly GoldenBlock[],
  depth = 0,
): Array<{ heading: GoldenHeading; depth: number }> {
  return blocks.flatMap((block) => {
    const inner = block.component === null ? depth : depth + 1;
    return [
      ...(block.heading ? [{ heading: block.heading, depth: inner }] : []),
      ...headingsOf(block.blocks, inner),
    ];
  });
}

/**
 * Cuts the Boons section into its boon headings.
 *
 * @param {readonly GoldenBlock[]} blocks - Blocks of the page
 * @param {readonly string[]} lines - Lines of the page
 * @returns {BoonEntry[]} Entries in source order
 */
function boonEntries(
  blocks: readonly GoldenBlock[],
  lines: readonly string[],
): BoonEntry[] {
  const headings = headingsOf(blocks);
  const first = headings.findIndex(
    ({ heading }) => heading.depth === 2 && /^boons\b/i.test(heading.text),
  );
  if (first === -1) return [];
  const rest = headings.slice(first + 1);
  const next = rest.findIndex(({ heading }) => heading.depth === 2);
  const section = next === -1 ? rest : rest.slice(0, next);
  const sectionEnd = next === -1 ? lines.length : rest[next].heading.line - 1;

  const named = section.flatMap(({ heading, depth }) => {
    const parsed = parseBoonHeading(heading);
    return parsed?.name ? [{ parsed, depth, line: heading.line }] : [];
  });
  return named.map(({ parsed, depth, line }, index) => {
    const limit = (named[index + 1]?.line ?? sectionEnd + 1) - 1;
    let endLine = limit;
    while (endLine > line && /^(?:-{3,})?$/.test(lines[endLine - 1].trim())) {
      endLine -= 1;
    }
    return {
      heading: parsed,
      depth,
      startLine: line,
      endLine,
      lines: lines.slice(line, limit),
      view: proseView(blocks, { from: line + 1, to: limit }),
    };
  });
}

/**
 * First line of prose of an entry.
 *
 * @param {BoonEntry} entry - Entry
 * @returns {string | undefined} The line without markup
 */
function firstProseLine({ lines }: BoonEntry): string | undefined {
  return lines
    .map((line) => plain(line))
    .find((line) => line.length > 0 && !line.startsWith('|'));
}

/**
 * Joins the text of entries.
 *
 * @param {readonly BoonEntry[]} entries - Entries
 * @returns {ProseView} One view
 */
function joinViews(entries: readonly BoonEntry[]): ProseView {
  return {
    text: entries.map(({ view }) => view.text).join('\n'),
    loose: entries.map(({ view }) => view.loose).join('\n'),
    stated: entries.flatMap(({ view }) => view.stated),
  };
}

/**
 * Reads the options of a boon with a variable cost.
 *
 * @param {BoonEntry} entry - Boon
 * @param {readonly BoonEntry[]} children - Boons nested in it
 * @param {SharedData} sharedData - Shared data
 * @returns {BoonSubOption[]} Nested boons, then the rows of its cost table
 */
function readSubOptions(
  entry: BoonEntry,
  children: readonly BoonEntry[],
  sharedData: SharedData,
): BoonSubOption[] {
  const options = new Map<string, BoonSubOption>();
  for (const child of children) {
    const { name, bpLabel } = child.heading;
    options.set(name, {
      name,
      bpValue: parseBpValue(bpLabel) ?? 0,
      effect: firstProseLine(child),
      tags: boonTags(name, bpLabel, child.view, sharedData),
    });
  }
  for (const row of parseCostTable(entry.lines, sharedData)) {
    if (!options.has(row.name)) options.set(row.name, row);
  }
  return [...options.values()];
}

/**
 * Reads the boons of a bloodline.
 *
 * @param {readonly GoldenBlock[]} blocks - Blocks of the page
 * @param {readonly string[]} lines - Lines of the page
 * @param {SharedData} sharedData - Shared data
 * @returns {ParsedBoon[]} Boons in source order; nested ones name their parent
 */
export function readBoons(
  blocks: readonly GoldenBlock[],
  lines: readonly string[],
  sharedData: SharedData,
): ParsedBoon[] {
  const entries = boonEntries(blocks, lines);
  const boons: ParsedBoon[] = [];
  const push = (
    entry: BoonEntry,
    view: ProseView,
    extra: Partial<ParsedBoon>,
  ): void => {
    const { name, bpLabel } = entry.heading;
    boons.push({
      name,
      bpLabel,
      bpValue: parseBpValue(bpLabel),
      sortOrder: boons.length,
      startLine: entry.startLine,
      endLine: entry.endLine,
      tags: boonTags(name, bpLabel, view, sharedData),
      ...extra,
    });
  };

  let index = 0;
  while (index < entries.length) {
    const entry = entries[index];
    const { name, bpLabel } = entry.heading;
    index += 1;
    if (!BOON_MECHANICS.variableCost.test(bpLabel)) {
      push(entry, entry.view, {});
      continue;
    }
    const children: BoonEntry[] = [];
    while (index < entries.length && entries[index].depth > entry.depth) {
      children.push(entries[index]);
      index += 1;
    }
    const subOptions = readSubOptions(entry, children, sharedData);
    const view = joinViews([entry, ...children]);
    if (subOptions.length === 0) {
      push(entry, view, {});
      continue;
    }
    push(entry, view, {
      bpValue: undefined,
      subOptions,
      subOptionMode: /pick any/i.test(bpLabel) ? 'pick-any' : 'choose-one',
      endLine: children[children.length - 1]?.endLine ?? entry.endLine,
    });
    for (const child of children) push(child, child.view, { parentName: name });
  }
  return boons;
}
