/**
 * @fileoverview Reads a spell file into the fields and the prose its metadata is made of.
 *
 * @module scripts/metadata/spellSource
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-14
 */

import {
  findElements,
  readElements,
  spellLevelOf,
  type SourceElement,
} from '@/lib/md/spellDocument';
import { toNativeMeasure } from '@/lib/units/nativeMeasure';
import { spellListEntries } from '@/modules/library/domain/spellLists';
import { clean, plain, type SharedData } from '.';
import { CASTING_TIME, COMPONENTS, DURATION } from './spellPatterns';

/**
 * Text of an attribute, or undefined for a flag, an empty value or an absent one.
 *
 * @param {SourceElement | undefined} element - Element
 * @param {string} name - Attribute name
 * @returns {string | undefined} Trimmed text
 */
function written(
  element: SourceElement | undefined,
  name: string,
): string | undefined {
  const value = element?.attributes[name];
  return typeof value === 'string' && value.trim() !== ''
    ? value.trim()
    : undefined;
}

/**
 * Whether an element carries a flag.
 *
 * @param {SourceElement | undefined} element - Element
 * @param {string} name - Attribute name
 * @returns {boolean} True for a bare flag or the text `true`
 */
function flagged(element: SourceElement | undefined, name: string): boolean {
  const value = element?.attributes[name];
  return value === true || value === 'true';
}

/**
 * Reads the level and the rarity off the `<Spell>` element.
 *
 * @param {SourceElement | undefined} spell - The `<Spell>` element
 * @param {SharedData} sharedData - Shared game data
 * @returns {{ level?: number, quality?: string }} Level, and the rarity above common
 */
function readSpellHeader(
  spell: SourceElement | undefined,
  sharedData: SharedData,
): { level?: number; quality?: string } {
  const qualities = sharedData?.spellData?.qualities || [
    'Legendary',
    'Epic',
    'Mythic',
    'Ancient',
  ];
  const level = spellLevelOf(spell);
  if (level === null) return {};
  if (level === 0) return { level };
  const rarity = (written(spell, 'rarity') ?? '').toLowerCase();
  const quality = qualities.find((name) =>
    rarity.startsWith(name.toLowerCase()),
  );
  return { level, quality };
}

/**
 * Reads the components off the `<Spell>` element.
 *
 * @param {SourceElement | undefined} spell - The `<Spell>` element
 * @returns {{ verbal?: boolean, somatic?: boolean, material?: boolean, materialDescription?: string }} Components, empty when none is written
 */
function readComponents(spell: SourceElement | undefined) {
  const content = written(spell, 'components');
  if (content === undefined) return {};

  const result: {
    verbal: boolean;
    somatic: boolean;
    material: boolean;
    materialDescription?: string;
  } = {
    verbal: COMPONENTS.verbal.test(content),
    somatic: COMPONENTS.somatic.test(content),
    material: COMPONENTS.material.test(content),
  };

  const materialMatch = content.match(COMPONENTS.materialDesc);
  if (materialMatch) {
    result.materialDescription = clean(materialMatch[1]);
  }

  return result;
}

/**
 * Parses casting time string into structured array of action types.
 *
 * @param {string} rawCastingTime - Raw casting time text
 * @returns {string[]} Array of casting time components
 */
function parseCastingTimeToArray(rawCastingTime: string): string[] {
  if (!rawCastingTime) return [];

  const castingTimes: string[] = [];
  const lowerText = rawCastingTime.toLowerCase();

  if (CASTING_TIME.minorAction.test(lowerText)) {
    castingTimes.push('Minor Action');
  }
  if (
    CASTING_TIME.action.test(lowerText) &&
    !castingTimes.includes('Minor Action')
  ) {
    castingTimes.push('action');
  }
  if (CASTING_TIME.reaction.test(lowerText)) {
    castingTimes.push('reaction');
  }

  const timeMatch = rawCastingTime.match(CASTING_TIME.timeDuration);
  if (timeMatch) {
    castingTimes.push(timeMatch[1].toLowerCase());
  }

  if (CASTING_TIME.ritual.test(lowerText)) {
    castingTimes.push('ritual');
  }

  if (castingTimes.length === 0) {
    castingTimes.push(rawCastingTime);
  }

  return castingTimes;
}

/**
 * Reads the casting time, the range and the duration off the `<Spell>` element.
 *
 * @param {SourceElement | undefined} spell - The `<Spell>` element
 * @returns {{ castingTime?: string[], castingTimeRaw?: string, range?: string, duration?: string, concentration?: boolean }} Properties written on the element
 */
function readSpellProperties(spell: SourceElement | undefined) {
  const result: {
    castingTime?: string[];
    castingTimeRaw?: string;
    range?: string;
    duration?: string;
    concentration?: boolean;
  } = {};

  const cost = written(spell, 'cost');
  if (cost !== undefined) {
    result.castingTimeRaw = plain(cost);
    result.castingTime = parseCastingTimeToArray(result.castingTimeRaw);
  }

  const range = written(spell, 'range');
  if (range !== undefined) result.range = toNativeMeasure(clean(range));

  const duration = written(spell, 'duration');
  if (duration !== undefined) {
    const durationText = clean(duration);
    result.concentration = DURATION.concentration.test(durationText);
    result.duration = durationText
      .replace(DURATION.concentrationPrefix, '')
      .trim();
  }

  return result;
}

/**
 * Stat lines the taggers read, by the `<Spell>` attribute that holds each.
 */
const STAT_LABELS: Readonly<Record<string, string>> = {
  cost: 'Casting Time',
  components: 'Components',
  duration: 'Duration',
  range: 'Range',
  targets: 'Targets',
};

/**
 * Writes the label an Overcast clause continues, with the gates its tag states.
 *
 * @param {SourceElement} overcast - The `<Overcast>` element
 * @returns {string} Lead such as `**Overcast (4th+) (per +1):**`
 */
function overcastLead(overcast: SourceElement): string {
  const at = written(overcast, 'at');
  const per = written(overcast, 'per');
  const gates = [at, per && `per ${per}`]
    .filter(Boolean)
    .map((gate) => ` (${gate})`);
  return `**Overcast${gates.join('')}:**${overcast.inline ? ' ' : ''}`;
}

/**
 * Writes an opening tag as the text the taggers read.
 *
 * @param {SourceElement} element - Element
 * @returns {string} A labelled stat line per `<Spell>` attribute, the lead of an Overcast, else the bare values
 */
function tagProse(element: SourceElement): string {
  if (element.name === 'SpellLists') return '';
  if (element.name === 'Overcast') return overcastLead(element);
  return Object.entries(element.attributes)
    .filter((entry): entry is [string, string] => typeof entry[1] === 'string')
    .map(([name, value]) => {
      const label = element.name === 'Spell' ? STAT_LABELS[name] : undefined;
      return label ? `> **${label}**: ${value}` : `> ${value}`;
    })
    .join('\n');
}

/**
 * Writes a spell as prose: each tag gives way to the rules text its attributes hold.
 *
 * @param {string} content - File text without frontmatter
 * @param {readonly SourceElement[]} tree - Elements of the file
 * @returns {string} Text with no component tag
 */
function spellProse(content: string, tree: readonly SourceElement[]): string {
  const edits: { start: number; end: number; text: string }[] = [];
  const visit = (element: SourceElement): void => {
    edits.push({ ...element.tagSpan, text: tagProse(element) });
    if (element.closed && element.span.end > element.tagSpan.end) {
      const end = element.bodyStart + element.body.length;
      edits.push({ start: end, end: element.span.end, text: '' });
    }
    element.children.forEach(visit);
  };
  tree.forEach(visit);
  return edits
    .sort((left, right) => right.start - left.start)
    .reduce(
      (text, edit) =>
        `${text.slice(0, edit.start)}${edit.text}${text.slice(edit.end)}`,
      content,
    );
}

/**
 * Reads the spell lists the `<SpellLists>` element names.
 *
 * @param {readonly SourceElement[]} tree - Elements of the file
 * @returns {Array<{ name: string, link: string, specialization?: string }>} Spell list references
 */
function readSpellLists(
  tree: readonly SourceElement[],
): { name: string; link: string; specialization?: string }[] {
  const members = written(findElements(tree, 'SpellLists')[0], 'members');
  const slugs = members?.match(/[A-Za-z0-9/-]+/g) ?? [];
  return spellListEntries(slugs, 'en').map((entry) => {
    const [, specialization] = entry.slug.split('/');
    return {
      name: entry.name,
      link: entry.link,
      ...(specialization ? { specialization } : {}),
    };
  });
}

/**
 * A spell file as its metadata reads it.
 *
 * @interface SpellSource
 * @property {{ level?: number, quality?: string }} header - Level, and the rarity above common
 * @property {ReturnType<typeof readSpellProperties>} properties - Casting time, range and duration
 * @property {ReturnType<typeof readComponents>} components - Components, empty when none is written
 * @property {boolean} ritual - Whether the spell carries the ritual flag
 * @property {ReturnType<typeof readSpellLists>} spellLists - Spell list references
 * @property {string} prose - File text with every tag written as the text the taggers read
 */
export interface SpellSource {
  header: { level?: number; quality?: string };
  properties: ReturnType<typeof readSpellProperties>;
  components: ReturnType<typeof readComponents>;
  ritual: boolean;
  spellLists: ReturnType<typeof readSpellLists>;
  prose: string;
}

/**
 * Reads a spell file.
 *
 * @param {string} content - File text without frontmatter
 * @param {SharedData} sharedData - Shared game data
 * @returns {SpellSource} Fields of the `<Spell>` element, its spell lists and its prose
 */
export function readSpellSource(
  content: string,
  sharedData: SharedData,
): SpellSource {
  const tree = readElements(content);
  const spell = findElements(tree, 'Spell')[0];
  return {
    header: readSpellHeader(spell, sharedData),
    properties: readSpellProperties(spell),
    components: readComponents(spell),
    ritual: flagged(spell, 'ritual'),
    spellLists: readSpellLists(tree),
    prose: spellProse(content, tree),
  };
}
