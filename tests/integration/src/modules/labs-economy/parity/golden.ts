/**
 * @fileoverview Loads a golden record and maps artifact links, colours and classes to the port's.
 *
 * @module tests/integration/src/modules/labs-economy/parity/golden
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { PALETTE } from '@/modules/labs-economy/domain/lib/palette';

/** Folder of the golden fixtures. */
export const GOLDEN_DIR = path.resolve(
  process.cwd(),
  'src/labs/.fixtures/economy/golden',
);

/** Base of the ported routes. */
const BASE = '/en/labs/economy';

/** One svg mark of the golden. */
interface GoldenMark {
  style?: string;
  [k: string]: unknown;
}

/** One svg of the golden, or a reference to a stored fuzz svg. */
interface GoldenSvg {
  fuzzRef?: string;
  inTemplate?: boolean;
  marks: GoldenMark[];
  [k: string]: unknown;
}

/** One table of the golden. */
interface GoldenTable {
  class: string | null;
  cellAttrs: [number, number, string, string][];
  [k: string]: unknown;
}

/** One legend of the golden. */
interface GoldenLegend {
  items: { style: string | null; [k: string]: unknown }[];
  [k: string]: unknown;
}

/** Golden record of one artifact page. */
interface Golden {
  route: string;
  title: string;
  mainText: string;
  outline: {
    headings: unknown[];
    tables: GoldenTable[];
    figures: unknown[];
    lists: { class: string | null; [k: string]: unknown }[];
    dls: unknown[];
    legends: GoldenLegend[];
    blocks: { class: string; text: string }[];
    links: [string, string][];
    controls: unknown[];
    count: string | null;
  };
  money: unknown[];
  fuzzes: unknown[];
  fuzzRows: unknown[];
  svgs: GoldenSvg[];
}

/** Fuzz svgs stored once by hash. */
const FUZZ: Record<string, GoldenSvg> = JSON.parse(
  readFileSync(path.join(GOLDEN_DIR, 'fuzz-svgs.json'), 'utf8'),
);

/**
 * Names the golden file of a route below the labs economy folder.
 *
 * @param {string[]} segments - Route segments after `economy`.
 * @returns {string} File name.
 */
export function goldenFile(segments: string[]): string {
  return `${segments.length ? segments.join('--') : 'home'}.json`;
}

/**
 * Maps an artifact link to the ported route.
 *
 * @param {string} href - Artifact href.
 * @param {string} route - Artifact route of the page.
 * @returns {string} Ported href.
 */
export function mapHref(href: string, route: string): string {
  if (href.startsWith('#') || /^[a-z]+:/.test(href)) return href;
  const u = new URL(href, `http://atlas${route}`);
  const p = u.pathname.replace(/index\.html$/, '').replace(/\/$/, '');
  return `${BASE}${p}${u.hash}`;
}

/**
 * Maps artifact colour variables in an inline style to theme properties.
 *
 * @param {string | null} style - Artifact style.
 * @returns {string | null} Ported style.
 */
export function mapStyle(style: string | null): string | null {
  if (style === null) return null;
  return style
    .replace(
      /var\(--([a-z0-9-]+)\)/g,
      (_m, n: string) => `var(${PALETTE[n] ?? `--${n}`})`,
    )
    .replace(/\btransparent\b/g, 'var(--color-transparent)');
}

/**
 * Normalises an inline style so spacing differences do not count.
 *
 * @param {string | null} style - Style.
 * @returns {string | null} Normalised style.
 */
export function tidyStyle(style: string | null): string | null {
  if (style === null) return null;
  return style
    .replace(/\s*([:;])\s*/g, '$1')
    .replace(/;$/, '')
    .trim();
}

/**
 * Picks the artifact block class the record compares.
 *
 * @param {string} c - Class attribute.
 * @returns {string} Block class.
 */
function blockClass(c: string): string {
  return /\b(claude|ruled|flag|note|marx|lede)\b/.exec(c)?.[1] as string;
}

/**
 * Puts one space between legend items whose artifact markup had none, as the port always does.
 *
 * @param {string} mainText - Golden page text.
 * @param {GoldenLegend[]} legends - Golden legends.
 * @returns {string} Page text with spaced legends.
 */
function spaceLegends(mainText: string, legends: GoldenLegend[]): string {
  return legends.reduce((t, l) => {
    const items = l.items.map((i) => String(i.text));
    return items.length > 1 ? t.split(items.join('')).join(items.join(' ')) : t;
  }, mainText);
}

/**
 * Loads the golden record of a route in the ported shape.
 *
 * @param {string[]} segments - Route segments after `economy`.
 * @returns {Record<string, unknown>} Golden record.
 */
export function loadGolden(segments: string[]): Record<string, unknown> {
  const g: Golden = JSON.parse(
    readFileSync(path.join(GOLDEN_DIR, goldenFile(segments)), 'utf8'),
  );
  const o = g.outline;
  return {
    title: g.title.replace(/ \| Damocles economy$/, ''),
    mainText: spaceLegends(g.mainText, o.legends),
    outline: {
      headings: o.headings,
      tables: o.tables.map(({ class: _c, ...t }) => ({
        ...t,
        cellAttrs: t.cellAttrs.map(([i, j, k, v]) => [
          i,
          j,
          k,
          k === 'style' ? tidyStyle(mapStyle(v)) : v,
        ]),
      })),
      figures: o.figures,
      lists: o.lists.map(({ class: _c, ...l }) => l),
      dls: o.dls,
      legends: o.legends.map((l) => ({
        ...l,
        items: l.items.map((i) => ({
          ...i,
          style: tidyStyle(mapStyle(i.style)),
        })),
      })),
      blocks: o.blocks.map((b) => ({
        class: blockClass(b.class),
        text: b.text,
      })),
      links: o.links.map(([t, h]) => [t, mapHref(h, g.route)]),
      controls: o.controls,
      count: o.count,
    },
    money: g.money,
    fuzzes: g.fuzzes,
    fuzzRows: g.fuzzRows,
    svgs: g.svgs.map((s) => {
      const full = s.fuzzRef
        ? { ...FUZZ[s.fuzzRef], inTemplate: s.inTemplate }
        : s;
      return {
        ...full,
        marks: full.marks.map((m) =>
          m.style === undefined
            ? m
            : { ...m, style: tidyStyle(mapStyle(m.style)) },
        ),
      };
    }),
  };
}
