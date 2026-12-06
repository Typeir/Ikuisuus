/**
 * @fileoverview Turns the text of one content file into tokens, links, headings and prose runs.
 * @module application/scanDocument
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */
import matter from 'gray-matter';

import type { Span } from '../domain/diagnostic.ts';
import type { Heading, LinkToken, ProseRun, Region, ScannedDocument, Token } from '../domain/document.ts';
import { anchorSlug } from '../grammar/anchorSlug.ts';
import { parseDiceExpression } from '../grammar/diceExpression.ts';
import { parseKeywordReference } from '../grammar/keywordExpression.ts';
import { withoutQuarantine } from '../grammar/quarantine.ts';
import { parseUnitExpression } from '../grammar/unitExpression.ts';
import { mapRegions, type RegionMap } from './regions.ts';

/** Matches every shortcode block and captures its sigil and inner text. */
const TOKEN_REGEX = /\[([#%=])\s*(.*?)\s*\1\]/g;

/** Matches a markdown link whose text may hold one level of brackets. */
const LINK_REGEX = /\[((?:[^\][\n]|\[[^\][\n]*\])*)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"\n]*")?\s*\)/g;

/** Matches a shortcode opener. */
const OPENER_REGEX = /\[[#%=](?=\s|kw:)/g;

/** Attribute names whose value becomes an anchor on the page. */
const ANCHOR_ATTRIBUTES = new Set(['title', 'name', 'id']);

/** Regions a rule never reads tokens or links from. */
const DEAD_REGIONS: ReadonlySet<Region> = new Set<Region>(['frontmatter', 'code']);

/**
 * Parses frontmatter without throwing on a broken block.
 *
 * @param {string} text - Whole file text
 * @returns {Record<string, unknown>} Frontmatter data, empty when unreadable
 */
function readFrontmatter(text: string): Record<string, unknown> {
  try {
    return matter(text).data as Record<string, unknown>;
  } catch {
    return {};
  }
}

/**
 * Builds one token from a shortcode match.
 *
 * @param {RegExpExecArray} match - Match of the token pattern
 * @param {Region} region - Region the block starts in
 * @returns {Token} Token with its parsed parts
 */
function toToken(match: RegExpExecArray, region: Region): Token {
  const span = { start: match.index, end: match.index + match[0].length };
  const inner = match[2] ?? '';
  if (match[1] === '#') return { kind: 'keyword', span, inner, region, reference: parseKeywordReference(inner) };
  if (match[1] === '%') return { kind: 'dice', span, inner, region, parsed: parseDiceExpression(inner) };
  return { kind: 'unit', span, inner, region, parsed: parseUnitExpression(inner) };
}

/**
 * Collects the headings of a file.
 *
 * @param {string} text - Whole file text
 * @param {RegionMap} regions - Region lookup of the file
 * @returns {Heading[]} Headings in file order
 */
function scanHeadings(text: string, regions: RegionMap): Heading[] {
  const headings: Heading[] = [];
  for (const match of text.matchAll(/^[ \t]{0,3}(#{1,6})\s+(.+?)\s*$/gm)) {
    if (regions.at(match.index) !== 'heading') continue;
    const headingText = (match[2] ?? '').replace(/[*_`]/g, '').trim();
    headings.push({
      depth: (match[1] ?? '').length,
      text: headingText,
      slug: anchorSlug(headingText),
      span: { start: match.index, end: match.index + match[0].trimEnd().length },
    });
  }
  return headings;
}

/**
 * Collects the markdown links of a file.
 *
 * @param {string} text - Whole file text
 * @param {RegionMap} regions - Region lookup of the file
 * @returns {LinkToken[]} Links in file order, images left out
 */
function scanLinks(text: string, regions: RegionMap): LinkToken[] {
  const links: LinkToken[] = [];
  for (const match of text.matchAll(LINK_REGEX)) {
    const region = regions.at(match.index);
    if (DEAD_REGIONS.has(region) || region === 'markup' || text[match.index - 1] === '!') continue;
    const url = match[2] ?? '';
    const urlStart = match.index + match[0].lastIndexOf(url);
    links.push({
      span: { start: match.index, end: match.index + match[0].length },
      urlSpan: { start: urlStart, end: urlStart + url.length },
      text: match[1] ?? '',
      url,
      region,
    });
  }
  return links;
}

/**
 * Collects the runs of prose that hold no token and no link.
 *
 * @param {string} text - Whole file text
 * @param {RegionMap} regions - Region lookup of the file
 * @param {readonly Span[]} blocked - Ranges taken by tokens and links
 * @returns {ProseRun[]} Runs in file order, split at every line end
 */
function scanProse(text: string, regions: RegionMap, blocked: readonly Span[]): ProseRun[] {
  const taken = new Uint8Array(text.length);
  for (const span of blocked) taken.fill(1, span.start, span.end);
  const runs: ProseRun[] = [];
  let start = -1;
  let current: Region = 'body';
  for (let offset = 0; offset <= text.length; offset += 1) {
    const region = offset < text.length ? regions.at(offset) : 'markup';
    const open = offset < text.length && taken[offset] === 0 && text[offset] !== '\n' && (region === 'body' || region === 'attribute');
    if (start !== -1 && (!open || region !== current)) {
      runs.push({ span: { start, end: offset }, region: current });
      start = -1;
    }
    if (open && start === -1) {
      start = offset;
      current = region;
    }
  }
  return runs;
}

/**
 * Scans one content file.
 *
 * @param {string} path - Path from the content root, forward slashes
 * @param {string} text - Whole file text
 * @returns {ScannedDocument} Tokens, links, headings and prose of the file
 */
export function scanDocument(path: string, text: string): ScannedDocument {
  const regions = mapRegions(text);
  const tokens: Token[] = [];
  const pattern = new RegExp(TOKEN_REGEX.source, 'g');
  for (let match = pattern.exec(text); match !== null; match = pattern.exec(text)) {
    const region = regions.at(match.index);
    if (!DEAD_REGIONS.has(region) && !match[0].includes('\n')) tokens.push(toToken(match, region));
  }
  const links = scanLinks(text, regions);
  const headings = scanHeadings(text, regions);
  const inToken = (offset: number): boolean => tokens.some((token) => offset >= token.span.start && offset < token.span.end);
  const unterminated = [...text.matchAll(OPENER_REGEX)]
    .filter((match) => !DEAD_REGIONS.has(regions.at(match.index)) && !inToken(match.index))
    .map((match) => ({ start: match.index, end: match.index + 2 }));
  const attributeAnchors = regions.attributes.filter((attribute) => ANCHOR_ATTRIBUTES.has(attribute.name)).map((attribute) => anchorSlug(attribute.value));
  return {
    path,
    locale: withoutQuarantine(path).split('/')[0] ?? '',
    text,
    frontmatter: readFrontmatter(text),
    headings,
    tokens,
    links,
    prose: scanProse(text, regions, [...tokens.map((token) => token.span), ...links.map((link) => link.span)]),
    unterminated,
    anchors: [...new Set([...headings.map((heading) => heading.slug), ...attributeAnchors].filter((slug) => slug !== ''))],
  };
}
