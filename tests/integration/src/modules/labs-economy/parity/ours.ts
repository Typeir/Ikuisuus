/**
 * @fileoverview Reads a rendered economy page into the golden record shape.
 *
 * @module tests/integration/src/modules/labs-economy/parity/ours
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import {
  cls,
  findAll,
  hasCls,
  isTemplate,
  norm,
  r2,
  svgText,
  text,
  walk,
} from './dom';
import { tidyStyle } from './golden';

/** Numeric svg attributes rounded to two decimals. */
const NUM_ATTRS = [
  'x',
  'y',
  'x1',
  'x2',
  'y1',
  'y2',
  'cx',
  'cy',
  'r',
  'rx',
  'width',
  'height',
];

/** Svg attributes copied as they are. */
const RAW_ATTRS = [
  'style',
  'data-tip',
  'opacity',
  'text-anchor',
  'transform',
  'stroke-dasharray',
  'stroke-width',
  'data-gp',
  'data-sector',
  'font-size',
];

/** Callout tones by the artifact block class they stand for. */
const TONES: Record<string, string> = {
  draft: 'claude',
  ruled: 'ruled',
  flag: 'flag',
  note: 'note',
};

/** Artifact swatch classes by the stopgap swatch class. */
const SWATCH: Record<string, string | null> = {
  swatch: null,
  'swatch square': 'sq',
};

/** Port block classes that stand for an artifact block. */
const BLOCK_CLASS = /\b(quote|lede)\b/;

/** Artifact block classes by the port block class. */
const BLOCKS: Record<string, string> = { quote: 'marx', lede: 'lede' };

/**
 * Reads one svg mark.
 *
 * @param {Element} el - Svg element.
 * @returns {Record<string, unknown>} Mark.
 */
function mark(el: Element): Record<string, unknown> {
  const o: Record<string, unknown> = { tag: el.localName };
  const c = cls(el);
  if (c) o.class = c;
  for (const k of NUM_ATTRS) {
    const v = el.getAttribute(k);
    if (v !== null && v !== '' && !Number.isNaN(Number(v)))
      o[k] = r2(Number(v));
  }
  const pts = el.getAttribute('points');
  if (pts !== null)
    o.points = pts.trim()
      ? pts
          .trim()
          .split(/\s+/)
          .map((p) => p.split(',').map((v) => r2(Number(v))))
      : [];
  for (const k of RAW_ATTRS) {
    const v = el.getAttribute(k);
    if (v !== null) o[k] = k === 'style' ? tidyStyle(v) : v;
  }
  if (el.hasAttribute('data-arkhe-tip'))
    o['data-tip'] = el.getAttribute('aria-description');
  if (el.localName === 'text') o.text = svgText(el);
  return o;
}

/**
 * Finds the chart class of the nearest chart ancestor.
 *
 * @param {Element} svg - Svg element.
 * @returns {string | null} Chart class.
 */
function chartOf(svg: Element): string | null {
  for (let p = svg.parentElement; p; p = p.parentElement)
    if (hasCls(p, 'chart')) return cls(p);
  return null;
}

/**
 * Reads one svg.
 *
 * @param {Element} svg - Svg element.
 * @param {boolean} inTemplate - Inside tooltip content.
 * @returns {Record<string, unknown>} Svg record.
 */
function svgRecord(svg: Element, inTemplate: boolean): Record<string, unknown> {
  const counts: Record<string, number> = {};
  const marks: Record<string, unknown>[] = [];
  walk(svg, (x) => {
    if (x === svg) return;
    counts[x.localName] = (counts[x.localName] ?? 0) + 1;
    if (x.localName !== 'g') marks.push(mark(x));
  });
  const rec: Record<string, unknown> = {
    viewBox: svg.getAttribute('viewBox') ?? undefined,
    class: cls(svg),
    ariaLabel: svg.getAttribute('aria-label'),
    inTemplate,
    chart: chartOf(svg),
    counts,
    marks,
  };
  for (const k of ['id', 'data-colour', 'width', 'height']) {
    const v = svg.getAttribute(k);
    if (v !== null) rec[k] = v;
  }
  return rec;
}

/**
 * Lifts the tooltip and colour of a cell wrapper onto the cell, where the artifact put them.
 *
 * @param {Element} cell - Table cell.
 * @returns {[string, string][]} Attribute pairs.
 */
function cellAttrs(cell: Element): [string, string][] {
  const out: [string, string][] = [];
  const kids = Array.from(cell.children);
  for (const k of kids)
    if (k.hasAttribute('data-arkhe-tip'))
      out.push(['data-tip', k.getAttribute('aria-description') as string]);
  for (const k of kids)
    if (
      k.localName === 'span' &&
      k.hasAttribute('style') &&
      (!k.hasAttribute('class') || hasCls(k, 'heat')) &&
      kids.length === 1 &&
      k.children.length === 0
    )
      out.push(['style', tidyStyle(k.getAttribute('style')) as string]);
  return out;
}

/**
 * Reads one table.
 *
 * @param {Element} t - Table element.
 * @returns {Record<string, unknown>} Table record.
 */
function tableRecord(t: Element): Record<string, unknown> {
  const section = (name: string) =>
    Array.from(t.children).find((x) => x.localName === name);
  const rowsOf = (sec: Element | undefined) =>
    sec ? Array.from(sec.children).filter((r) => r.localName === 'tr') : [];
  const cellsOf = (tr: Element) =>
    Array.from(tr.children).filter(
      (c) => c.localName === 'td' || c.localName === 'th',
    );
  const body = rowsOf(section('tbody'));
  const cells = body.map((tr) => cellsOf(tr).map((c) => text(c)));
  const attrs: unknown[] = [];
  const rowAttrs: Record<string, string>[] = [];
  body.forEach((tr, i) => {
    const ra: Record<string, string> = {};
    for (const k of [
      'id',
      'data-row',
      'data-status',
      'data-sector',
      'data-text',
    ]) {
      const v = tr.getAttribute(k);
      if (v !== null) ra[k] = v;
    }
    if (Object.keys(ra).length) rowAttrs.push(ra);
    cellsOf(tr).forEach((c, j) =>
      cellAttrs(c).forEach(([k, v]) => attrs.push([i, j, k, v])),
    );
  });
  return {
    id: t.getAttribute('id'),
    head: rowsOf(section('thead')).map((tr) => cellsOf(tr).map((c) => text(c))),
    rows: cells.length,
    cols: cells.reduce((a, r) => Math.max(a, r.length), 0),
    cells,
    cellAttrs: attrs,
    rowAttrs,
  };
}

/**
 * Reads one form control.
 *
 * @param {Element} c - Control.
 * @param {Document} doc - Page document.
 * @returns {Record<string, unknown>} Control record.
 */
function controlRecord(c: Element, doc: Document): Record<string, unknown> {
  const labelled = c.getAttribute('aria-labelledby');
  const toggle = c.getAttribute('data-scope') === 'toggle-group';
  return {
    tag: c.localName,
    id: c.getAttribute('name') ?? c.getAttribute('id'),
    aria:
      c.getAttribute('aria-label') ??
      (labelled ? norm(doc.getElementById(labelled)?.textContent ?? '') : null),
    pressed: c.getAttribute('aria-pressed'),
    dataColour:
      c.getAttribute('data-colour') ??
      (toggle ? c.getAttribute('data-value') : null),
    placeholder: c.getAttribute('placeholder'),
    text: text(c),
    options:
      c.localName === 'select'
        ? Array.from(c.children)
            .filter((o) => o.localName === 'option')
            .map((o) => [o.getAttribute('value'), text(o)])
        : undefined,
  };
}

/**
 * Maps a stopgap swatch class to the artifact's.
 *
 * @param {string | null} c - Swatch class.
 * @returns {string | null} Artifact class.
 */
function swatchClass(c: string | null): string | null {
  return c !== null && c in SWATCH ? SWATCH[c] : c;
}

/**
 * Names the artifact block class of a callout, if the element is one.
 *
 * @param {Element} el - Element.
 * @returns {string | undefined} Block class.
 */
function toneOf(el: Element): string | undefined {
  const tone = hasCls(el, 'callout')
    ? Object.keys(TONES).find((t) => hasCls(el, t))
    : undefined;
  return tone ? TONES[tone] : undefined;
}

/**
 * Reads a list item class, taking the tone of a callout it wraps as the artifact's item class.
 *
 * @param {Element} li - List item.
 * @returns {string | null} Item class.
 */
function itemClass(li: Element): string | null {
  const only = li.children.length === 1 ? li.children[0] : undefined;
  return (only && toneOf(only)) ?? cls(li);
}

/**
 * Reads the record of a rendered page.
 *
 * @param {Document} doc - Page document with chrome removed.
 * @returns {Record<string, unknown>} Page record.
 */
export function ourRecord(doc: Document): Record<string, unknown> {
  const main = doc.body;
  const legends = findAll(
    main,
    (x) =>
      x.localName === 'div' && (hasCls(x, 'legend') || hasCls(x, 'fz-legend')),
  ).map((l) => ({
    for: l.getAttribute('data-for'),
    hidden: l.hasAttribute('hidden'),
    items: Array.from(l.children)
      .filter((x) => x.localName === 'span')
      .map((s) => {
        const i = s.querySelector('i');
        return {
          text: text(s),
          style: tidyStyle(i?.getAttribute('style') ?? null),
          class: i ? swatchClass(cls(i)) : null,
        };
      }),
  }));
  const blocks = findAll(
    main,
    (x) => ['p', 'li', 'div', 'blockquote'].includes(x.localName),
    true,
  ).flatMap((b) => {
    const name = toneOf(b) ?? BLOCKS[BLOCK_CLASS.exec(cls(b) ?? '')?.[1] ?? ''];
    return name ? [{ class: name, text: text(b) }] : [];
  });
  const controls = findAll(
    main,
    (x) =>
      ['select', 'input'].includes(x.localName) ||
      (x.localName === 'button' && x.getAttribute('role') !== 'combobox'),
  ).map((c) => controlRecord(c, doc));
  const count = findAll(main, (x) => hasCls(x, 'count'))[0];
  const svgs = findAll(
    main,
    (x) =>
      x.localName === 'svg' &&
      !x.closest('[data-scope]:not([data-scope="hint-tip"])'),
  ).map((s) =>
    svgRecord(s, !!s.parentElement?.closest('[data-scope="hint-tip"]')),
  );
  return {
    mainText: text(main),
    outline: {
      headings: findAll(main, (x) => /^h[1-6]$/.test(x.localName), true).map(
        (h) => ({
          level: Number(h.localName[1]),
          id: h.getAttribute('id'),
          text: text(h),
        }),
      ),
      tables: findAll(main, (x) => x.localName === 'table').map(tableRecord),
      figures: findAll(main, (x) => x.localName === 'figure').map((f) => ({
        class: cls(f),
        caption: f.querySelector('figcaption')
          ? text(f.querySelector('figcaption') as Element)
          : null,
      })),
      lists: findAll(
        main,
        (x) => x.localName === 'ul' || x.localName === 'ol',
        true,
      ).map((l) => ({
        tag: l.localName,
        items: Array.from(l.children)
          .filter((x) => x.localName === 'li')
          .map((li) => ({
            id: li.getAttribute('id'),
            class: itemClass(li),
            text: text(li),
          })),
      })),
      dls: findAll(main, (x) => x.localName === 'dl').map((d) =>
        Array.from(d.children)
          .filter((x) => x.localName === 'dt' || x.localName === 'dd')
          .map((x) => [x.localName, text(x)]),
      ),
      legends,
      blocks,
      links: findAll(main, (x) => x.localName === 'a', true).map((a) => [
        text(a),
        a.getAttribute('href'),
      ]),
      controls,
      count: count ? text(count) : null,
    },
    money: findAll(
      main,
      (x) =>
        x.hasAttribute('data-gp') && (x.localName === 'span' || hasCls(x, 'm')),
    ).map((m) => [
      m.getAttribute('data-gp') === ''
        ? null
        : Number(m.getAttribute('data-gp')),
      m.getAttribute('data-sector'),
    ]),
    fuzzes: findAll(main, (x) => x.hasAttribute('data-fuzz')).map((f) => {
      const tpl = Array.from(f.children).find(isTemplate);
      const sub = tpl ? findAll(tpl, (x) => cls(x) === 'fz-sub')[0] : undefined;
      const b = tpl?.querySelector('b');
      return {
        ariaLabel: f.getAttribute('aria-label'),
        name: b ? text(b) : null,
        sub: sub ? text(sub) : null,
      };
    }),
    fuzzRows: findAll(main, (x) => cls(x) === 'fuzz-row').map((f) => {
      const nm = findAll(f, (x) => cls(x) === 'fz-name')[0];
      return { name: nm ? text(nm) : null };
    }),
    svgs,
  };
}
