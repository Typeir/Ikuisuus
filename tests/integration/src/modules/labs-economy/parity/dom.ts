/**
 * @fileoverview DOM helpers that read rendered pages the way the golden extractor read the artifact.
 *
 * @module tests/integration/src/modules/labs-economy/parity/dom
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

/** Elements that add a space at both ends of their text. */
export const BLOCK = new Set([
  'p',
  'li',
  'td',
  'th',
  'tr',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'div',
  'dt',
  'dd',
  'br',
  'section',
  'figure',
  'figcaption',
  'blockquote',
  'ul',
  'ol',
  'table',
  'thead',
  'tbody',
  'header',
  'nav',
  'cite',
  'dl',
  'select',
  'option',
  'input',
  'button',
]);

/** Elements whose text the golden left out. */
const SKIP = new Set(['svg', 'template', 'script', 'style']);

/**
 * Collapses whitespace runs and trims.
 *
 * @param {string} s - Text.
 * @returns {string} Normalised text.
 */
export function norm(s: string): string {
  return s.replace(/\s+/g, ' ').trim();
}

/**
 * Rounds to two decimals.
 *
 * @param {number} v - Number.
 * @returns {number} Rounded number.
 */
export function r2(v: number): number {
  return Math.round(v * 100) / 100;
}

/**
 * Tells whether an element stands in for the golden's template element.
 *
 * @param {Element} el - Element.
 * @returns {boolean} True for hidden tooltip content.
 */
export function isTemplate(el: Element): boolean {
  return el.getAttribute('data-scope') === 'hint-tip';
}

/**
 * Tells whether an element is the visual part of an Arkhé select, whose hidden native select carries the same options.
 *
 * @param {Element} el - Element.
 * @returns {boolean} True for the select label and trigger.
 */
export function isWidgetPart(el: Element): boolean {
  return (
    el.parentElement?.getAttribute('data-scope') === 'select' &&
    ['label', 'control'].includes(el.getAttribute('data-part') ?? '')
  );
}

/**
 * Reads the class attribute with CSS module names turned back into their source names.
 *
 * @param {Element} el - Element.
 * @returns {string | null} Source class names.
 */
export function cls(el: Element): string | null {
  const raw = (el.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);
  const names = raw.map((t) => /^_(.+)_[a-z0-9]+$/.exec(t)?.[1] ?? t);
  return names.length ? names.join(' ') : null;
}

/**
 * Tells whether the class names hold a token.
 *
 * @param {Element} el - Element.
 * @param {string} token - Class name.
 * @returns {boolean} True when present.
 */
export function hasCls(el: Element, token: string): boolean {
  return (cls(el) ?? '').split(' ').includes(token);
}

/**
 * Visits an element and its descendants with the template flag the golden walk used.
 *
 * @param {Element} n - Root.
 * @param {(el: Element, inTemplate: boolean) => void} f - Visitor.
 * @param {boolean} [inTemplate] - Inside tooltip content.
 * @returns {void}
 */
export function walk(
  n: Element,
  f: (el: Element, inTemplate: boolean) => void,
  inTemplate = false,
): void {
  f(n, inTemplate);
  for (const c of Array.from(n.children))
    walk(c, f, inTemplate || isTemplate(n));
}

/**
 * Collects matching elements in document order.
 *
 * @param {Element} n - Root.
 * @param {(el: Element) => boolean} pred - Match.
 * @param {boolean} [noTemplate] - Leaves out tooltip content.
 * @returns {Element[]} Matches.
 */
export function findAll(
  n: Element,
  pred: (el: Element) => boolean,
  noTemplate = false,
): Element[] {
  const out: Element[] = [];
  walk(n, (x, t) => {
    if (pred(x) && !(noTemplate && t)) out.push(x);
  });
  return out;
}

/**
 * Builds the text of an element as the golden extractor did.
 *
 * @param {Node} n - Node.
 * @returns {string} Text.
 */
export function text(n: Node): string {
  const parts: string[] = [];
  const go = (x: Node) => {
    if (x.nodeType === 3) {
      parts.push(x.nodeValue ?? '');
      return;
    }
    if (x.nodeType !== 1) return;
    const el = x as Element;
    const block = BLOCK.has(el.localName);
    if (SKIP.has(el.localName) || isTemplate(el) || isWidgetPart(el)) {
      if (block) parts.push(' ');
      return;
    }
    if (block) parts.push(' ');
    x.childNodes.forEach(go);
    if (block) parts.push(' ');
  };
  go(n);
  return norm(parts.join(''));
}

/**
 * Joins every text node under an svg element.
 *
 * @param {Element} n - Element.
 * @returns {string} Text.
 */
export function svgText(n: Element): string {
  return norm(n.textContent ?? '');
}
