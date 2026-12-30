/**
 * @fileoverview Bloodline Metadata Patterns
 * @description Pre-compiled regex patterns for the bloodline metadata generator.
 *
 * @module scripts/metadata/bloodlinePatterns
 * @version 1.0.0
 * @author Typeir
 * @since 2026-04-14
 */

/**
 * HTML and MDX markup patterns for table-cell content.
 *
 * @property {RegExp} markdownLink - Markdown link
 */
export const MARKUP = {
  markdownLink: /\[([^\]]+)\]\(([^)]+)\)/g,
} as const;

/**
 * Boon heading parsing patterns.
 *
 * @property {RegExp} inlineCost - Inline BP cost suffix
 * @property {RegExp} bpValue - Numeric BP value
 */
export const BOON = {
  inlineCost: /^(.*?)[\s\-–—]*\(([^)]+BP[^)]*)\)\s*$/i,
  bpValue: /(?:^|\b)(\d{1,3})\s*BP\b/i,
} as const;

/**
 * Proficiency detection patterns for boon tagging.
 *
 * @property {ReadonlyArray<{ pattern: RegExp; tag: string }>} tools - Tool proficiency matchers
 * @property {RegExp} instrument - Musical instrument keyword
 * @property {RegExp} weaponMastery - Weapon mastery keyword
 */
export const PROFICIENCY = {
  tools: [
    { pattern: /mason'?s tools?/i, tag: 'mason-tools' },
    { pattern: /navigator'?s tools?/i, tag: 'navigators-tools' },
    { pattern: /tinkerer'?s tools?/i, tag: 'tinkerers-tools' },
    { pattern: /artisan'?s tools?/i, tag: 'artisans-tools' },
    { pattern: /thieves'? tools?/i, tag: 'thieves-tools' },
    { pattern: /lockpick set/i, tag: 'lockpicks' },
  ] as ReadonlyArray<{ pattern: RegExp; tag: string }>,
  instrument: /\binstrument\b|\bmusical\b/i,
  weaponMastery: /\bmartial weapon\b|\bweapon mastery\b|\bmastery\b/i,
} as const;

/**
 * Boon mechanic detection patterns.
 *
 * @property {RegExp} variableCost - Variable/choice BP cost in label
 * @property {RegExp} repose - Repose-recharge detection
 * @property {RegExp} recovery - Recovery-recharge detection
 * @property {RegExp} limitedUses - Limited uses per tier bonus
 * @property {RegExp} defence - Defence, Deflect or Dodge mechanic
 * @property {RegExp} reach - Weapon reach
 * @property {RegExp} extraDamage - Extra damage dealing
 * @property {RegExp} minorAction - Minor Action
 * @property {RegExp} reaction - Reaction
 * @property {RegExp} concentration - Concentration
 * @property {RegExp} spellcasting - Spellcasting or casting spells
 * @property {RegExp} innateSpellcasting - Innate spellcasting
 * @property {RegExp} cantrip - Cantrip
 * @property {RegExp} materialComponents - Material components or spellcasting focus
 */
export const BOON_MECHANICS = {
  variableCost: /\bvariable\b|\bchoose one\b|\bpick one\b|\bpick any\b/i,
  repose: /\brepose\b/,
  recovery: /\brecovery\b/,
  limitedUses: /\b(per|equal to your tier bonus)\b/i,
  defence: /\bdefence\b|\bdeflect\b|\bdodge\b|\bunarmou?red\b/i,
  reach: /\breach\b/i,
  extraDamage: /\bextra\b[\s\S]{0,20}\bdamage\b|\bdeal extra\b/i,
  minorAction: /\bminor action\b/i,
  reaction: /\breaction\b/i,
  concentration: /\bconcentrat(?:e|ion)\b/i,
  spellcasting: /\bspellcasting\b|\bcast\b[\s\S]{0,12}\bspell\b/i,
  innateSpellcasting: /\binnate spellcasting\b/i,
  cantrip: /\bcantrip\b/i,
  materialComponents: /\bmaterial components?\b|\bspellcasting focus\b/i,
} as const;
