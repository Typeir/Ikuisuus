/**
 * @fileoverview Parity of every economy atlas page with the golden record of the artifact build.
 *
 * @module tests/integration/src/modules/labs-economy/parity.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { renderToStaticMarkup } from 'react-dom/server';
import { compileLabPage } from '@/modules/labs/application/compileLabPage';
import { listLabPages } from '@/modules/labs/infrastructure/labsContent';
import { diff, textDiff, type Difference } from './parity/diff';
import { loadGolden } from './parity/golden';
import { ourRecord } from './parity/ours';

vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children }: React.ComponentProps<'a'>) => (
    <a href={`/en${href}`}>{children}</a>
  ),
}));

/** Economy routes below the labs folder. */
const PAGES = listLabPages().filter((s) => s[0] === 'economy');

/**
 * Compiles and renders one page, then drops the relocated site chrome.
 *
 * @param {string[]} segments - Route segments below `labs`.
 * @returns {Promise<{ title: string; doc: Document }>} Title and parsed page.
 */
async function renderPage(
  segments: string[],
): Promise<{ title: string; doc: Document }> {
  const page = await compileLabPage(segments, 'en');
  const html = renderToStaticMarkup(<>{page?.content}</>);
  const doc = new DOMParser().parseFromString(
    `<!DOCTYPE html><html><body>${html}</body></html>`,
    'text/html',
  );
  doc.querySelectorAll('[data-chrome]').forEach((el) => el.remove());
  return { title: page?.title ?? '', doc };
}

/**
 * Lists every difference between a rendered page and its golden record.
 *
 * @param {string[]} segments - Route segments below `labs`.
 * @returns {Promise<Difference[]>} Differences.
 */
async function differences(segments: string[]): Promise<Difference[]> {
  const { title, doc } = await renderPage(segments);
  const golden = loadGolden(segments.slice(1));
  const ours = ourRecord(doc);
  const { mainText, title: goldenTitle, ...rest } = golden;
  const { mainText: ourText, ...ourRest } = ours;
  return [
    ...diff(goldenTitle, title, 'title'),
    ...textDiff(mainText as string, ourText as string),
    ...diff(rest, ourRest),
  ];
}

describe('economy atlas parity', () => {
  it('ports all 37 pages', () => {
    expect(PAGES).toHaveLength(37);
  });

  it.each(PAGES.map((s) => [s.join('/'), s]))(
    '%s matches its golden record',
    async (_name, segments) => {
      expect(await differences(segments as string[])).toEqual([]);
    },
    120000,
  );
});
