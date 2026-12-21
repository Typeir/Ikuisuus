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
 * @property {RegExp} listItem - HTML list item
 * @property {RegExp} tooltipText - Tooltip display
 * @property {RegExp} htmlTag - Any HTML tag for stripping
 * @property {RegExp} tooltipWrapper - Full Tooltip wrapper with both spans
 * @property {RegExp} markdownLink - Markdown link
 */
export const MARKUP = {
  listItem: /<li>([\s\S]*?)<\/li>/g,
  tooltipText: /<Tooltip><span>(.*?)<\/span>/,
  htmlTag: /<[^>]+>/g,
  tooltipWrapper:
    /<Tooltip>\s*<span>(.*?)<\/span>\s*<span>[\s\S]*?<\/span>\s*<\/Tooltip>/gi,
  markdownLink: /\[([^\]]+)\]\(([^)]+)\)/g,
} as const;

/**
 * Section boundary detection patterns.
 *
 * @property {RegExp} boons - Boons section start
 * @property {RegExp} h2Heading - Any H2 heading (section boundary)
 * @property {RegExp} coreFeatures - Core Features section with content capture
 */
export const SECTION = {
  boons: /^##\s+Boons\b/i,
  h2Heading: /^##\s+/,
  coreFeatures: /## Core Features\s*\n([\s\S]*?)(?=\n---|\n## )/,
} as const;

/**
 * Boon heading parsing patterns.
 *
 * @property {RegExp} spanHeading - Span-annotated
 * @property {RegExp} plainHeading - Plain heading
 * @property {RegExp} inlineCost - Inline BP cost suffix
 * @property {RegExp} bpValue - Numeric BP value
 * @property {RegExp} budgetPattern - Budget declaration
 * @property {RegExp} headingGuard - H5/H6 heading level guard
 */
export const BOON = {
  spanHeading: /^#{5,6}\s+(.+?)\s*<span>(.*?)<\/span>\s*$/i,
  plainHeading: /^#{5,6}\s+(.+)$/,
  inlineCost: /^(.*?)[\s\-–—]*\(([^)]+BP[^)]*)\)\s*$/i,
  bpValue: /(?:^|\b)(\d{1,3})\s*BP\b/i,
  budgetPattern: /budget of \*\*(\d+)\s+Boon Points?\*\*/i,
  headingGuard: /^#{5,6}\s+/,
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
