/**
 * @fileoverview Lists the named features of a stat block in reading order.
 *
 * @module scripts/metadata/monster/outline
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { FEATURE_COMPONENTS } from '../golden/features';
import type { GoldenBlock, GoldenHeading } from '../golden/types';
import type { LineRange } from '../golden/views';
import { plain } from '../textUtils';

/** Trigger of the features a section holds. */
export type Trigger =
  | 'passive'
  | 'action'
  | 'attack'
  | 'minor_action'
  | 'reaction';

/** Kinds of legendary deed. */
export type DeedKind = 'act' | 'stratagem' | 'lair' | 'phase';

/**
 * A named feature and where it stands.
 *
 * @property {string} name - Name without markup or aside
 * @property {Trigger} trigger - Trigger of its section
 * @property {DeedKind} [deed] - Kind of deed
 * @property {GoldenBlock} [block] - Component that holds it
 * @property {LineRange} range - Its lines; the last one stands before the next feature
 * @property {number} titleLine - Line of the name
 */
export interface FeatureEntry {
  name: string;
  trigger: Trigger;
  deed?: DeedKind;
  block?: GoldenBlock;
  range: LineRange;
  titleLine: number;
}

/** Section headings by the trigger they give. */
const SECTIONS: ReadonlyArray<readonly [RegExp, Trigger | 'deeds']> = [
  [/^(?:legendary\s+)?deeds?$/i, 'deeds'],
  [/^(?:bonus|minor)\s*actions?$/i, 'minor_action'],
  [/^reactions?$/i, 'reaction'],
  [/^(?:major\s+)?actions?$/i, 'action'],
  [/^attacks?$/i, 'attack'],
  [/^(?:features?|traits?)$/i, 'passive'],
];

/** Headings that name the kind of the deeds below them. */
const DEED_KINDS: Readonly<Record<string, DeedKind>> = {
  act: 'act',
  resist: 'act',
  stratagem: 'stratagem',
  lair: 'lair',
  phase: 'phase',
};

/** Components that hold a stat block. */
export const STAT_COMPONENTS = ['Monster', 'Statlet'];

/** A list item that opens with its name in bold. */
const BOLD_ITEM = /^\s*[-*]\s*\*\*([^*]+?)\.?\*\*(?!\s*:)/;

/** Heading that is a caster's spell table. */
const SPELLCASTING = /^spellcasting/i;

/**
 * Section heading a block states, when it is one.
 *
 * @param {string} name - Heading without markup
 * @returns {Trigger | 'deeds' | undefined} Section
 */
function sectionOf(name: string): Trigger | 'deeds' | undefined {
  return SECTIONS.find(([pattern]) => pattern.test(name))?.[1];
}

/**
 * Trigger of a component outside every known section.
 *
 * @param {GoldenBlock} block - Component
 * @returns {Trigger} Trigger
 */
function ownTrigger({ component, slots }: GoldenBlock): Trigger {
  const cost = slots.cost?.text ?? '';
  if (/reaction/i.test(cost)) return 'reaction';
  if (/minor/i.test(cost)) return 'minor_action';
  if (component === 'Attack') return 'attack';
  return component === 'Action' ? 'action' : 'passive';
}

/**
 * Walks one stat block and keeps the section it is in.
 */
class Outline {
  public readonly entries: FeatureEntry[] = [];
  private section?: Trigger | 'deeds';
  private deed?: DeedKind;

  /**
   * @param {boolean} statlet - Whether the block is a statlet, which has no sections of its own at the start
   */
  public constructor(private readonly statlet: boolean) {}

  /**
   * Reads a block and its children.
   *
   * @param {GoldenBlock} block - Block
   * @param {boolean} listed - Whether list items below may be features
   */
  public visit(block: GoldenBlock, listed: boolean): void {
    let bullets = listed;
    const { heading } = block;
    const parts = [
      ...(heading ? [{ line: heading.line, heading }] : []),
      ...block.prose.map((prose) => ({ line: prose.line, prose })),
      ...block.blocks.map((child) => ({ line: child.line, child })),
    ].sort((a, b) => a.line - b.line);
    for (const part of parts) {
      if ('heading' in part) {
        if (FEATURE_COMPONENTS.includes(block.component ?? '')) {
          this.add(part.heading, block);
          bullets =
            listed && !this.deed && !SPELLCASTING.test(plain(part.heading.text));
        } else this.enter(part.heading);
      } else if ('prose' in part) {
        if (bullets) this.addItems(part.prose.text, part.line);
      } else if (!STAT_COMPONENTS.includes(part.child.component ?? '')) {
        this.visit(part.child, bullets);
      }
    }
  }

  /**
   * Reads a heading that stands outside every feature component.
   *
   * @param {GoldenHeading} heading - Heading
   */
  private enter(heading: GoldenHeading): void {
    const name = plain(heading.text);
    const section = sectionOf(name);
    const kind = DEED_KINDS[name.toLowerCase()];
    if (section) {
      this.section = section;
      this.deed = undefined;
    } else if (kind && this.section === 'deeds') {
      this.deed = kind;
    } else if (SPELLCASTING.test(name) || (heading.depth <= 3 && !this.statlet)) {
      this.section = undefined;
      this.deed = undefined;
      if (SPELLCASTING.test(name)) this.add(heading);
    } else if (this.section || this.statlet) this.add(heading);
  }

  /**
   * Adds a feature.
   *
   * @param {GoldenHeading} heading - Its heading
   * @param {GoldenBlock} [block] - Its component
   */
  private add(heading: GoldenHeading, block?: GoldenBlock): void {
    const declared = DEED_KINDS[block?.slots.deed?.text ?? ''];
    if (declared) this.deed = declared;
    const inDeeds = this.section === 'deeds' || declared !== undefined;
    const section = this.section === 'deeds' ? undefined : this.section;
    this.entries.push({
      name: plain(heading.text),
      trigger:
        (this.statlet ? undefined : section) ??
        (block ? ownTrigger(block) : 'passive'),
      ...(inDeeds && this.deed ? { deed: this.deed } : {}),
      ...(block ? { block } : {}),
      range: { from: block?.line ?? heading.line, to: 0 },
      titleLine: heading.line,
    });
  }

  /**
   * Adds the list items that open with a name in bold.
   *
   * @param {string} text - Prose
   * @param {number} first - Line of its first row
   */
  private addItems(text: string, first: number): void {
    if (!this.section || this.statlet) return;
    if (this.section === 'deeds' && this.deed !== 'act') return;
    text.split('\n').forEach((row, offset) => {
      const name = row.match(BOLD_ITEM)?.[1];
      if (!name) return;
      const line = first + offset;
      this.entries.push({
        name: plain(name.replace(/\./g, '')),
        trigger: this.section === 'deeds' ? 'action' : this.section!,
        ...(this.deed ? { deed: this.deed } : {}),
        range: { from: line, to: 0 },
        titleLine: line,
      });
    });
  }
}

/**
 * Lists the lines at which a feature above them ends.
 *
 * @param {readonly GoldenBlock[]} blocks - Blocks of the page
 * @returns {number[]} First lines of the headings and named components
 */
export function boundariesOf(blocks: readonly GoldenBlock[]): number[] {
  return blocks.flatMap((block) => [
    ...(block.heading ? [block.line, block.heading.line] : []),
    ...boundariesOf(block.blocks),
  ]);
}

/**
 * Lists the features of a stat block.
 *
 * @param {GoldenBlock} block - Monster or statlet
 * @param {readonly number[]} boundaries - Lines at which a feature ends
 * @returns {FeatureEntry[]} Features in reading order, those of inner statlets left out
 */
export function outlineOf(
  block: GoldenBlock,
  boundaries: readonly number[],
): FeatureEntry[] {
  const statlet = block.component === 'Statlet';
  const outline = new Outline(statlet);
  outline.visit(statlet ? { ...block, heading: undefined } : block, true);
  const starts = [
    ...boundaries,
    ...outline.entries.map(({ range }) => range.from),
  ].sort((a, b) => a - b);
  return outline.entries
    .sort((a, b) => a.titleLine - b.titleLine)
    .map((entry) => ({
      ...entry,
      range: {
        from: entry.range.from,
        to:
          (starts.find((line) => line > entry.titleLine) ?? block.endLine + 1) -
          1,
      },
    }));
}
