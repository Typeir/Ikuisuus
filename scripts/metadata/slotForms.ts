/**
 * @fileoverview Reads slot-form content back into the line shapes the metadata
 * generators parse.
 * @description The generators read v1 markdown
 *
 * @module scripts/metadata/slotForms
 * @version 0.1.0
 * @author Typeir
 * @since 2026-09-06
 */

/**
 * A host or block tag read off the page.
 *
 * @property {string} name - Tag name
 * @property {Record<string, string | true>} attrs - Attributes; a bare flag is `true`
 * @property {number} start - First line index
 * @property {number} end - Last line index of the opening tag
 */
export interface HostTag {
  name: string;
  attrs: Record<string, string | true>;
  start: number;
  end: number;
}

const TAG_OPEN = /^<([A-Z]\w*)\b/;
const ATTRIBUTE = /([\w-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|\{([^}]*)\}))?/g;
const BLOCK_LINE = /^<\/?(?:Trait|Action|Feature|Overcast|Attack|SpellList)\b[^>]*>\s*$/;
const TABLE_LINE = /^\s*(?:<\/?Column\b[^>]*>|<Row\b[^>]*>.*<\/Row>)\s*$/;
const OVERCAST_INLINE = /^<Overcast\b([^>]*)>(.*)<\/Overcast>\s*$/;
const OVERCAST_OPEN = /^<Overcast\b([^>]*)>\s*$/;

/**
 * Reads the tag that opens on a line
 *
 * @param {string[]} lines - File lines
 * @param {number} start - Line the tag opens on
 * @returns {HostTag | null} The tag, or null when the line opens none
 */
export function readHostTag(lines: string[], start: number): HostTag | null {
  const open = lines[start]?.match(TAG_OPEN);
  if (!open) return null;
  let end = start;
  while (end < lines.length && !/>\s*$/.test(lines[end])) end += 1;
  if (end >= lines.length) return null;
  const text = lines
    .slice(start, end + 1)
    .join(' ')
    .replace(/^<\w+/, '')
    .replace(/\/?>\s*$/, '');
  const attrs: Record<string, string | true> = {};
  for (const match of text.matchAll(ATTRIBUTE)) {
    attrs[match[1]] = match[2] ?? match[3] ?? match[4] ?? true;
  }
  return { name: open[1], attrs, start, end };
}

/**
 * Text of an attribute, or undefined for a flag or an absent one.
 *
 * @param {HostTag} tag - Tag
 * @param {string} name - Attribute name
 * @returns {string | undefined} Trimmed text
 */
export function textAttr(tag: HostTag, name: string): string | undefined {
  const value = tag.attrs[name];
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;
}

/**
 * Replaces the lines `start..end` with `replacement`, padded with blank lines
 * so the file never gets shorter.
 *
 * @param {string[]} lines - File lines, mutated
 * @param {number} start - First line to replace
 * @param {number} end - Last line to replace
 * @param {string[]} replacement - New lines
 */
export function splice(lines: string[], start: number, end: number, replacement: string[]): void {
  const span = end - start + 1;
  const padded = [...replacement];
  while (padded.length < span) padded.push('');
  lines.splice(start, span, ...padded);
}

/**
 * Ordinal of a whole number
 *
 * @param {number} value - Number
 * @returns {string} Ordinal
 */
export function ordinal(value: number): string {
  const rest = value % 100;
  if (rest >= 11 && rest <= 13) return `${value}th`;
  const suffix = { 1: 'st', 2: 'nd', 3: 'rd' }[value % 10] ?? 'th';
  return `${value}${suffix}`;
}

/**
 * Word with its first letter upper-cased.
 *
 * @param {string} word - Word
 * @returns {string} Capitalised word
 */
function capitalize(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

/**
 * Index of the first line opening the named tag, or -1.
 *
 * @param {string[]} lines - File lines
 * @param {string} name - Tag name
 * @param {number} [from] - Line to start from
 * @returns {number} Line index
 */
export function findTag(lines: string[], name: string, from = 0): number {
  const pattern = new RegExp(`^<${name}\\b`);
  for (let i = from; i < lines.length; i += 1) if (pattern.test(lines[i])) return i;
  return -1;
}

/**
 * Blanks every line that is only a block tag
 *
 * @param {string[]} lines - File lines, mutated
 */
function blankBlockTags(lines: string[]): void {
  for (let i = 0; i < lines.length; i += 1) if (BLOCK_LINE.test(lines[i])) lines[i] = '';
}

/**
 * Bold lead of an Overcast clause, with the gates its tag states.
 *
 * @param {string} attributes - Attribute text of the `<Overcast>` tag
 * @returns {string} Lead such as `**Overcast (4th+) (per +1):**`
 */
function overcastLead(attributes: string): string {
  const gates: Record<string, string> = {};
  for (const match of attributes.matchAll(ATTRIBUTE)) {
    const value = (match[2] ?? match[3] ?? '').trim();
    if (value) gates[match[1]] = value;
  }
  const written = [gates.at, gates.per && `per ${gates.per}`].filter(Boolean).map((gate) => ` (${gate})`);
  return `**Overcast${written.join('')}:**`;
}

/**
 * Restores a spell's blockquote header from its `<Spell>` tag and writes its
 * `<Overcast>` elements as the `**Overcast:**` lines the generator reads.
 *
 * @param {string} text - File text, frontmatter blanked or present
 * @returns {string} Text on the v1 form
 */
export function unslotSpell(text: string): string {
  const lines = text.split('\n');
  const at = findTag(lines, 'Spell');
  if (at < 0) return text;
  const tag = readHostTag(lines, at);
  if (!tag) return text;

  const header: string[] = [];
  const level = textAttr(tag, 'level');
  if (level !== undefined) {
    if (/^(?:cantrip|0)$/i.test(level)) header.push('> _Cantrip_');
    else {
      const rarity = textAttr(tag, 'rarity');
      const rare = rarity && rarity.toLowerCase() !== 'common' ? ` ${capitalize(rarity)}` : '';
      const ritual = tag.attrs.ritual === true || tag.attrs.ritual === 'true' ? ' (Ritual)' : '';
      const number = Number(level);
      const phrase = Number.isFinite(number) ? ordinal(number) : level;
      header.push(`> _${phrase}-Level${rare} Spell${ritual}_`);
    }
  }
  const labels: Array<[string, string]> = [
    ['cost', 'Casting Time'],
    ['components', 'Components'],
    ['duration', 'Duration'],
    ['range', 'Range'],
    ['targets', 'Targets'],
  ];
  for (const [slot, label] of labels) {
    const value = textAttr(tag, slot);
    if (value !== undefined) header.push(`> **${label}**: ${value}`);
  }
  splice(lines, tag.start, tag.end, header);

  const overcast = textAttr(tag, 'overcast');
  for (let i = 0; i < lines.length; i += 1) {
    const inline = lines[i].match(OVERCAST_INLINE);
    if (inline) {
      lines[i] = `${overcastLead(inline[1])} ${inline[2].trim()}`;
      continue;
    }
    const open = lines[i].match(OVERCAST_OPEN);
    if (open) {
      lines[i] = overcastLead(open[1]);
      continue;
    }
    if (/^<\/Spell>\s*$/.test(lines[i])) {
      lines[i] = overcast ? `**Overcast:** ${overcast}` : '';
    }
  }
  blankBlockTags(lines);
  return lines.join('\n');
}

/**
 * Writes every `<Attack>` tag back as the accuracy sentence the generator
 * reads
 *
 * @param {string[]} lines - File lines, mutated
 */
function restoreAttacks(lines: string[]): void {
  let from = 0;
  for (;;) {
    const at = findTag(lines, 'Attack', from);
    if (at < 0) break;
    const tag = readHostTag(lines, at);
    if (!tag) break;
    splice(lines, tag.start, tag.end, [attackSentence(tag)]);
    from = tag.start + 1;
  }
  for (let i = 0; i < lines.length; i += 1) if (TABLE_LINE.test(lines[i])) lines[i] = '';
}

/**
 * Accuracy sentence of an `<Attack>` tag.
 *
 * @param {HostTag} tag - Attack tag
 * @returns {string} Sentence such as `Accuracy +9, reach 1 stride, one creature.`
 */
function attackSentence(tag: HostTag): string {
  const reach = textAttr(tag, 'reach');
  const range = textAttr(tag, 'range');
  const span = [reach && `reach ${reach}`, range && `range ${range}`].filter(Boolean).join(' or ');
  const parts = [`Accuracy ${textAttr(tag, 'accuracy') ?? ''}`.trim(), span, textAttr(tag, 'targets') ?? 'one creature'];
  return `${parts.filter(Boolean).join(', ')}.`;
}

/**
 * Tier bonus a lethality implies
 *
 * @param {string} lethality - Rating text
 * @returns {number | null} Bonus, or null when unreadable
 */
function tierBonusFor(lethality: string): number | null {
  const fraction = lethality.match(/^(\d+)\/(\d+)/);
  const value = fraction
    ? Number(fraction[1]) / Number(fraction[2])
    : Number(lethality.match(/^\d+/)?.[0]);
  return Number.isFinite(value) ? Math.max(1, Math.ceil(value / 3)) : null;
}

/**
 * Kind of stat block a slot tag describes.
 */
type StatKind = 'creature' | 'object';

/**
 * Stat table columns per kind, as `[slot, header]` pairs.
 */
const STAT_COLUMNS: Record<StatKind, ReadonlyArray<readonly [string, string]>> = {
  creature: [
    ['defence', 'Defence'],
    ['deflect', 'Deflect'],
    ['dodge', 'Dodge'],
    ['hitPoints', 'Hit Points'],
    ['poise', 'Poise'],
    ['stability', 'Stability'],
    ['speed', 'Speed'],
  ],
  object: [
    ['defence', 'Defence'],
    ['deflect', 'Deflect'],
    ['dodge', 'Dodge'],
    ['hitPoints', 'Hit Points'],
    ['damageThreshold', 'Damage Threshold'],
  ],
};

/**
 * Stat bullets per kind, as `[slot, label]` pairs.
 */
const STAT_BULLETS: Record<StatKind, ReadonlyArray<readonly [string, string]>> = {
  creature: [
    ['saves', 'Saving Throws'],
    ['skills', 'Skills'],
    ['resistances', 'Damage Resistances'],
    ['vulnerabilities', 'Damage Vulnerabilities'],
    ['immunities', 'Damage Immunities'],
    ['conditionImmunities', 'Condition Immunities'],
    ['senses', 'Senses'],
    ['languages', 'Languages'],
  ],
  object: [
    ['size', 'Size'],
    ['material', 'Material'],
    ['resistances', 'Damage Resistances'],
    ['vulnerabilities', 'Damage Vulnerabilities'],
    ['immunities', 'Damage Immunities'],
    ['conditionImmunities', 'Condition Immunities'],
  ],
};

/**
 * Stat table, ability table and stat bullets of a slot tag, on the v1 form.
 *
 * @param {(name: string) => string | undefined} get - Attribute reader
 * @param {StatKind} kind - Block kind; an object has no ability table or Lethality
 * @returns {string[]} Header lines
 */
function statLines(get: (name: string) => string | undefined, kind: StatKind): string[] {
  const header: string[] = [];
  const columns = STAT_COLUMNS[kind];
  if (columns.some(([slot]) => get(slot) !== undefined)) {
    header.push(
      `| ${columns.map(([, label]) => `**${label}**`).join(' | ')} |`,
      `| ${columns.map(() => '---').join(' | ')} |`,
      `| ${columns.map(([slot]) => get(slot) ?? '').join(' | ')} |`,
      '',
    );
  }

  const scores = kind === 'creature' ? ['str', 'dex', 'con', 'wis', 'cha'].map(get) : [];
  if (scores.some((score) => score !== undefined)) {
    header.push(
      '| STR | DEX | CON | WIS | CHA |',
      '| --- | --- | --- | --- | --- |',
      `| ${scores.map((score) => score ?? '').join(' | ')} |`,
      '',
    );
  }

  const lethality = kind === 'creature' ? get('lethality') : undefined;
  if (lethality) {
    const xp = get('xp');
    header.push(`- **Lethality**: ${lethality}${xp ? ` (${xp} XP)` : ''}`);
  }
  const derived = lethality ? tierBonusFor(lethality) : null;
  const tierBonus = kind === 'creature' ? (get('tierBonus') ?? (derived === null ? undefined : `+${derived}`)) : undefined;
  if (tierBonus) header.push(`- **Tier Bonus**: ${tierBonus}`);

  for (const [slot, label] of STAT_BULLETS[kind]) {
    const value = get(slot);
    if (value !== undefined) header.push(`- **${label}**: ${value}`);
  }
  return header;
}

/**
 * Restores the v1 header, tables and bullets from each `<Monster>` tag and a
 * quoted block from each `<Statlet>`.
 *
 * @param {string} text - File text
 * @returns {string} Text on the v1 form
 */
export function unslotMonster(text: string): string {
  const lines = text.split('\n');
  if (findTag(lines, 'Monster') < 0 && findTag(lines, 'Statlet') < 0) return text;

  let from = 0;
  for (;;) {
    const at = findTag(lines, 'Monster', from);
    if (at < 0) break;
    const tag = readHostTag(lines, at);
    if (!tag) break;
    const get = (name: string): string | undefined => textAttr(tag, name);
    const header: string[] = [];

    const size = get('size');
    const type = get('type');
    const alignment = get('alignment');
    if (size && type && alignment) header.push(`_${size} ${type}, ${alignment}_`, '');
    header.push(...statLines(get, 'creature'));

    splice(lines, tag.start, tag.end, header);
    from = tag.start + Math.max(header.length, tag.end - tag.start + 1);
  }
  for (let i = 0; i < lines.length; i += 1) if (/^<\/Monster>\s*$/.test(lines[i])) lines[i] = '';
  unslotStatlets(lines);
  restoreAttacks(lines);
  blankBlockTags(lines);
  return lines.join('\n');
}

const STATLET_CLOSE = /^<\/Statlet>\s*$/;
const HEADING_LINE = /^#{1,6}\s+\**(.+?)\**\s*$/;
const FEATURE_BLOCK = /^<(?:Trait|Action|Attack|Feature)\b/;
const STATLET_TAG = /^<\/?(?:Trait|Action|Attack|Feature|Overcast|SpellList|Column|Row)\b/;

/**
 * Section prefix a statlet feature bullet carries, from its block tag and cost.
 *
 * @param {HostTag | null} block - Block tag holding the feature
 * @returns {string} `''` for a trait, else `Actions — `, `Minor Actions — ` or `Reactions — `
 */
function sectionPrefix(block: HostTag | null): string {
  if (!block || block.name === 'Trait') return '';
  const cost = textAttr(block, 'cost') ?? '';
  if (/reaction/i.test(cost)) return 'Reactions — ';
  if (/minor/i.test(cost)) return 'Minor Actions — ';
  return 'Actions — ';
}

/**
 * One statlet feature as the single bullet line the quoted-block reader parses.
 *
 * @param {string[]} lines - File lines
 * @param {number} heading - Feature heading line
 * @param {number} until - Exclusive end of the feature body
 * @param {number} floor - Line above which the block tag is not searched
 * @returns {string} Bullet such as `- **Actions — Bite.** Accuracy +5, reach 1 stride, one creature. …`
 */
function featureBullet(lines: string[], heading: number, until: number, floor: number): string {
  let block: HostTag | null = null;
  for (let i = heading - 1; i > floor; i -= 1) {
    if (FEATURE_BLOCK.test(lines[i])) {
      block = readHostTag(lines, i);
      break;
    }
  }
  const body: string[] = [];
  for (let i = heading + 1; i < until; i += 1) {
    if (STATLET_TAG.test(lines[i])) {
      const tag = lines[i].startsWith('</') ? null : readHostTag(lines, i);
      if (tag) i = tag.end;
      continue;
    }
    if (lines[i].trim()) body.push(lines[i].trim());
  }
  const lead = block?.name === 'Attack' ? attackSentence(block) : '';
  const name = lines[heading].match(HEADING_LINE)?.[1].trim() ?? '';
  return `- **${sectionPrefix(block)}${name}.** ${[lead, ...body].filter(Boolean).join(' ')}`.trimEnd();
}

/**
 * Writes each `<Statlet>` back as the quoted block the generator reads, keeping every feature on its own line number.
 *
 * @param {string[]} lines - File lines, mutated
 */
function unslotStatlets(lines: string[]): void {
  let from = 0;
  for (;;) {
    const at = findTag(lines, 'Statlet', from);
    if (at < 0) break;
    const tag = readHostTag(lines, at);
    if (!tag) break;
    let close = tag.end + 1;
    while (close < lines.length && !STATLET_CLOSE.test(lines[close])) close += 1;

    const headings: number[] = [];
    for (let i = tag.end + 1; i < close; i += 1) if (HEADING_LINE.test(lines[i])) headings.push(i);
    const [title, ...features] = headings;
    const get = (name: string): string | undefined => textAttr(tag, name);
    const kind: StatKind = get('kind') === 'creature' ? 'creature' : 'object';

    const block: string[] = [];
    if (title !== undefined) block.push(`#### ${lines[title].match(HEADING_LINE)?.[1].trim()}`, '');
    const size = get('size');
    if (kind === 'creature' && size) {
      const alignment = get('alignment');
      block.push(`_${[size, get('type')].filter(Boolean).join(' ')}${alignment ? `, ${alignment}` : ''}_`, '');
    }
    block.push(...statLines(get, kind));
    features.forEach((line, index) => {
      while (block.length < line - tag.start) block.push('');
      block.push(featureBullet(lines, line, features[index + 1] ?? close, index === 0 ? title : features[index - 1]));
    });
    while (block.length < close - tag.start) block.push('');

    const quoted = block.map((line) => (line ? `> ${line}` : '>'));
    if (close < lines.length) splice(lines, tag.start, close, [...quoted, '']);
    else splice(lines, tag.start, close - 1, quoted);
    from = tag.start + quoted.length;
  }
}

/**
 * Whether the `<Feat>` tag carries the repeatable flag.
 *
 * @param {string} text - File text
 * @returns {boolean} True when repeatable
 */
export function featRepeatable(text: string): boolean {
  const lines = text.split('\n');
  const at = findTag(lines, 'Feat');
  if (at < 0) return false;
  const value = readHostTag(lines, at)?.attrs.repeatable;
  return value === true || value === 'true';
}

/**
 * Restores a feat's italic prerequisite line and its ability sentence from
 * the `<Feat>` tag.
 *
 * @param {string} text - File text
 * @returns {string} Text on the v1 form
 */
export function unslotFeat(text: string): string {
  const lines = text.split('\n');
  const at = findTag(lines, 'Feat');
  if (at < 0) return text;
  const tag = readHostTag(lines, at);
  if (!tag) return text;

  const prerequisite = textAttr(tag, 'prerequisite');
  splice(lines, tag.start, tag.end, prerequisite ? [`_Prerequisite: ${prerequisite}_`] : []);

  const ability = textAttr(tag, 'ability');
  for (let i = 0; i < lines.length; i += 1) {
    if (/^<\/Feat>\s*$/.test(lines[i])) {
      lines[i] = ability ? `Increase your ${ability} score by 1.` : '';
    }
  }
  blankBlockTags(lines);
  return lines.join('\n');
}

/**
 * Unwraps the blocks a bloodline conversion added.
 *
 * @description The generator reads the Core Features values and the boon
 * budget off the slots themselves
 *
 * @param {string} text - File text
 * @returns {string} Text the boon parser reads as it always did
 */
export function unslotBloodline(text: string): string {
  const lines = text.split('\n');
  if (findTag(lines, 'Bloodline') < 0) return text;

  const open: boolean[] = [];
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (/^\s*<\/?(?:Bloodline|Boons)\b[^>]*>\s*$/.test(line)) {
      lines[i] = '';
      continue;
    }
    const opening = line.match(/^\s*<Feature\b([^>]*)>\s*$/);
    if (opening) {
      const collapsible = /\bcollapsible\b/.test(opening[1]);
      open.push(collapsible);
      lines[i] = collapsible
        ? `<Collapsible${/\bopen\b/.test(opening[1]) ? ' open' : ''}>`
        : '';
      continue;
    }
    if (/^\s*<\/Feature>\s*$/.test(line)) {
      lines[i] = open.pop() ? '</Collapsible>' : '';
    }
  }
  blankBlockTags(lines);
  return lines.join('\n');
}

/**
 * Restores a trinket's category line under the title and its bold stat lines
 * at the end from the `<Trinket>` tag.
 *
 * @param {string} text - File text
 * @returns {string} Text on the v1 form
 */
export function unslotTrinket(text: string): string {
  const lines = text.split('\n');
  const at = findTag(lines, 'Trinket');
  if (at < 0) return text;
  const tag = readHostTag(lines, at);
  if (!tag) return text;

  const category = textAttr(tag, 'category');
  splice(lines, tag.start, tag.end, category ? [category] : []);

  const stats: Array<[string, string]> = [
    ['damage', 'Damage'],
    ['properties', 'Properties'],
    ['range', 'Range'],
    ['burden', 'Weight'],
  ];
  const statLines = stats
    .map(([slot, label]) => [label, textAttr(tag, slot)] as const)
    .filter((entry): entry is readonly [string, string] => entry[1] !== undefined)
    .map(([label, value]) => `**${label}**: ${value}`);
  const close = lines.findIndex((line) => /^<\/Trinket>\s*$/.test(line));
  if (close >= 0) lines.splice(close, 1, ...(statLines.length ? statLines : ['']));
  return lines.join('\n');
}
