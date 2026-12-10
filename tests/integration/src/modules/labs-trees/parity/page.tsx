/**
 * @fileoverview Compiles, renders and normalises a labs trees page for the parity test.
 *
 * @module tests/integration/src/modules/labs-trees/parity/page
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { createProcessor } from '@mdx-js/mdx';
import { render, type RenderResult } from '@testing-library/react';

import remarkAspect from '@/lib/md/remarkAspect';
import remarkDiceRoll from '@/lib/md/remarkDiceRoll';
import remarkKeyword from '@/lib/md/remarkKeyword';
import remarkUnit from '@/lib/md/remarkUnit';

import {
  readFixture,
  spellsGoldenText,
} from '@tests/fixtures/labs-trees/harness';
import { compileLabPage } from '@/modules/labs/application/compileLabPage';
import treesStyles from '@/modules/labs-trees/presentation/components/trees.module.scss';

/**
 * Golden text and rail of an artifact screen.
 *
 * @property {string} text - Main text, whitespace as the artifact had it.
 * @property {string} rail - Rail markup.
 */
export interface GoldenScreen {
  text: string;
  rail: string;
}

/**
 * Removes every whitespace character, since JSX and the artifact template place spaces differently.
 *
 * @param {string} s - Text.
 * @returns {string} Text without whitespace.
 */
export function squash(s: string): string {
  return s.replace(/\s+/g, '');
}

/**
 * Returns the golden screen of a route, or null for a route the artifact has no screen for.
 *
 * @param {string[]} segments - Route segments below `labs`.
 * @returns {GoldenScreen | null} Golden screen.
 */
export function goldenFor(segments: string[]): GoldenScreen | null {
  const [, page, sub] = segments;
  if (page === 'spells' && sub) return null;
  if (page === 'spells') {
    const { rail } = readFixture<{ rail: string }>('ui/route-spells.json');
    return { text: spellsGoldenText(), rail };
  }
  return readFixture<GoldenScreen>(`ui/route-${page ?? 'overview'}.json`);
}

/**
 * Returns the normalised text of an element, each Arkhé select read as the native select the artifact drew.
 *
 * @param {Element} root - Element.
 * @returns {string} Text without whitespace.
 */
export function normalisedText(root: Element): string {
  const clone = root.cloneNode(true) as Element;
  clone
    .querySelectorAll('[data-scope="select"][data-part="root"]')
    .forEach((sel) => {
      const label = sel.hasAttribute('data-label-hidden')
        ? ''
        : (sel.querySelector('label')?.textContent ?? '');
      const options = [...sel.querySelectorAll('select option')]
        .map((o) => o.textContent ?? '')
        .join('');
      sel.replaceWith(clone.ownerDocument.createTextNode(label + options));
    });
  return squash(clone.textContent ?? '');
}

/**
 * Returns the rail text the artifact markup shows.
 *
 * @param {string} html - Rail markup.
 * @returns {string} Rail text.
 */
export function railText(html: string): string {
  return html.replace(/<[^>]+>/g, '');
}

/**
 * Compiles and renders a page through the real labs compiler.
 *
 * @param {string[]} segments - Route segments below `labs`.
 * @returns {Promise<{view: RenderResult, ms: number}>} Rendered page and compile time.
 */
export async function renderPage(
  segments: string[],
): Promise<{ view: RenderResult; ms: number }> {
  const start = performance.now();
  const page = await compileLabPage(segments, 'en');
  const ms = performance.now() - start;
  if (!page) throw new Error(`no page for ${segments.join('/')}`);
  return { view: render(<>{page.content}</>), ms };
}

/**
 * Returns the main area and rail of a rendered page.
 *
 * @param {HTMLElement} container - Rendered page.
 * @returns {{main: string, rail: string}} Normalised main text and rail text.
 */
export function screenOf(container: HTMLElement): {
  main: string;
  rail: string;
} {
  const main = container.querySelector(`.${treesStyles.main}`);
  if (!main) throw new Error('no trees frame on the page');
  return {
    main: normalisedText(main),
    rail: container.querySelector('nav ol')?.textContent ?? '',
  };
}

/**
 * Node of the MDX syntax tree, as far as the rewrite walk reads it.
 *
 * @property {string} type - Node type.
 * @property {string} [name] - Element name.
 * @property {MdNode[]} [children] - Child nodes.
 */
interface MdNode {
  type: string;
  name?: string;
  children?: MdNode[];
}

/**
 * Elements the library text plugins emit.
 *
 * @constant PLUGIN_ELEMENTS
 * @type {ReadonlySet<string>}
 */
const PLUGIN_ELEMENTS: ReadonlySet<string> = new Set([
  'Aspect',
  'DiceRoll',
  'Unit',
  'Keyword',
]);

/**
 * Runs the library text plugins over a page and lists each element they emit with the element it sits in.
 *
 * @param {string} source - Page source.
 * @returns {{name: string, inside: string}[]} Emitted elements and their nearest named parent.
 */
export function pluginRewrites(
  source: string,
): { name: string; inside: string }[] {
  const tree = createProcessor().parse(source) as unknown as MdNode;
  for (const plugin of [
    remarkAspect,
    remarkDiceRoll,
    remarkUnit,
    remarkKeyword,
  ]) {
    const transform = (plugin as unknown as () => (t: MdNode) => void)();
    transform(tree);
  }
  const out: { name: string; inside: string }[] = [];
  const walk = (node: MdNode, inside: string): void => {
    if (node.name && PLUGIN_ELEMENTS.has(node.name))
      out.push({ name: node.name, inside });
    const next =
      node.name && !PLUGIN_ELEMENTS.has(node.name) ? node.name : inside;
    node.children?.forEach((c) => walk(c, next));
  };
  walk(tree, '');
  return out;
}

/**
 * Describes where two normalised texts first differ, empty when equal.
 *
 * @param {string} want - Golden text.
 * @param {string} got - Rendered text.
 * @returns {string} Difference note.
 */
export function firstDifference(want: string, got: string): string {
  if (want === got) return '';
  let i = 0;
  while (i < want.length && want[i] === got[i]) i++;
  return `at ${i}: want "${want.slice(Math.max(0, i - 40), i + 60)}" got "${got.slice(Math.max(0, i - 40), i + 60)}"`;
}
