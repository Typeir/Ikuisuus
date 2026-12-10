/**
 * @fileoverview Parity of every labs trees page and recorded interaction with the artifact snapshots.
 * @description Compiles each page through the real labs compiler, renders it, and compares its text with the artifact text.
 *
 * @module tests/integration/src/modules/labs-trees/parity.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { writeFileSync } from 'node:fs';

import { cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { VOCATIONS_BY_SLUG } from '@tests/fixtures/labs-trees/corpus';
import { readFixture } from '@tests/fixtures/labs-trees/harness';
import { clearLabPageCache } from '@/modules/labs/application/compileLabPage';
import {
  listLabPages,
  readLabPage,
} from '@/modules/labs/infrastructure/labsContent';
import { DATA_ELEMENTS } from '@/modules/labs-trees/presentation/components/data/treesData';
import { POINTS_COPY } from '@/modules/labs-trees/presentation/copy/treesCopy';
import { resetTreesStore } from '@/modules/labs-trees/presentation/state/treesStore';
import {
  firstDifference,
  goldenFor,
  pluginRewrites,
  railText,
  renderPage,
  screenOf,
  squash,
} from './parity/page';
import { replay, type RecordedAction } from './parity/replay';

vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children, ...rest }: React.ComponentProps<'a'>) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

/**
 * Trees routes below the labs folder.
 *
 * @constant PAGES
 * @type {string[][]}
 */
const PAGES = listLabPages().filter((s) => s[0] === 'trees');

/**
 * Recorded sequence of one vocation, mode and pricing.
 *
 * @property {string} slug - Vocation slug.
 * @property {string} mode - Starting mode.
 * @property {string} pricing - Starting pricing.
 * @property {{action: RecordedAction, copied?: string}[]} steps - Recorded steps.
 */
interface Sequence {
  slug: string;
  mode: string;
  pricing: string;
  steps: { action: RecordedAction; copied?: string }[];
}

/**
 * Sequences the artifact generator recorded.
 *
 * @constant SEQUENCES
 * @type {string[]}
 */
const SEQUENCES = ['bard', 'revenant', 'warrior'].flatMap((slug) =>
  ['any-picks', 'any-points', 'own-picks', 'own-points'].map(
    (key) => `${slug}-${key}`,
  ),
);

/**
 * Returns the step index before which each snapshot was taken.
 *
 * @param {Sequence} seq - Sequence.
 * @returns {[string, number][]} Snapshot names and step indexes.
 */
function snapshotPoints(seq: Sequence): [string, number][] {
  const at = (pred: (a: RecordedAction, i: number) => boolean): number =>
    seq.steps.findIndex((s, i) => pred(s.action, i));
  const end: [string, number] = ['end', seq.steps.length - 1];
  if (seq.pricing === 'picks')
    return [['filled', at((a) => a.a === 'undo' && a.i === 1)], end];
  const copy = at((a) => a.a === 'copy');
  return [
    ['bought', at((a) => a.a === 'lvl')],
    ['costs', at((a, i) => i > copy && a.a === 'budget' && a.v === 'max')],
    end,
  ];
}

/**
 * Writes a parity note when `TREES_PARITY_DUMP` names a folder.
 *
 * @param {string} name - Note name.
 * @param {unknown} data - Note body.
 * @returns {void}
 */
function dump(name: string, data: unknown): void {
  if (process.env.TREES_PARITY_DUMP)
    writeFileSync(
      `${process.env.TREES_PARITY_DUMP}/${name}.json`,
      JSON.stringify(data, null, 1),
    );
}

describe('labs trees parity', () => {
  beforeAll(() => {
    Element.prototype.scrollTo = vi.fn();
    Element.prototype.scrollIntoView = vi.fn();
  });

  beforeEach(() => {
    window.localStorage.clear();
    resetTreesStore();
  });

  afterEach(() => {
    cleanup();
  });

  it('ports all 33 pages', () => {
    expect(PAGES).toHaveLength(33);
  });

  it.each(PAGES.map((s) => [s.join('/'), s]))(
    '%s matches the artifact screen',
    async (name, segments) => {
      const { view, ms } = await renderPage(segments as string[]);
      const golden = goldenFor(segments as string[]);
      const ours = screenOf(view.container);
      const note = golden
        ? firstDifference(squash(golden.text), ours.main)
        : '';
      const rewrites = pluginRewrites(
        readLabPage(segments as string[])?.source ?? '',
      );
      const shown = rewrites.filter((r) => !DATA_ELEMENTS.includes(r.inside));
      dump(`page--${(name as string).replace(/\//g, '--')}`, {
        ms,
        note,
        rewrites: rewrites.length,
        shown,
      });
      expect(shown).toEqual([]);
      if (!golden) {
        expect(ours.main.length).toBeGreaterThan(0);
        return;
      }
      expect(note).toBe('');
      expect(ours.rail).toBe(railText(golden.rail));
    },
    120000,
  );

  it('matches the Findings screen with the median budget', async () => {
    const user = userEvent.setup();
    const { view } = await renderPage(['trees', 'findings']);
    await user.click(
      view.getByRole('button', { name: POINTS_COPY.budgets[0][1] }),
    );
    const golden = readFixture<{ text: string }>(
      'ui/route-findings-median.json',
    );
    expect(
      firstDifference(squash(golden.text), screenOf(view.container).main),
    ).toBe('');
  }, 120000);

  it.each(SEQUENCES)(
    'replays the %s sequence',
    async (key) => {
      const user = userEvent.setup();
      const seq = readFixture<Sequence>(`sequences/${key}.golden.json`);
      const v = VOCATIONS_BY_SLUG[seq.slug];
      const { view } = await renderPage(['trees', seq.slug]);
      const points = new Map(snapshotPoints(seq).map(([snap, i]) => [i, snap]));
      const notes: Record<string, string> = {};
      for (const [i, step] of seq.steps.entries()) {
        const snap = points.get(i);
        if (snap) {
          const golden = readFixture<{ text: string }>(
            `ui/sequence-${key}-${snap}.json`,
          );
          notes[snap] = firstDifference(
            squash(golden.text),
            screenOf(view.container).main,
          );
        }
        await replay(user, view.container, v, step.action);
        if (step.copied !== undefined)
          notes[`copied@${i}`] =
            step.copied === view.container.querySelector('textarea')?.value
              ? ''
              : 'copy text differs';
      }
      dump(`sequence--${key}`, notes);
      expect(Object.values(notes).filter(Boolean)).toEqual([]);
      expect(points.size).toBe(seq.pricing === 'picks' ? 2 : 3);
    },
    300000,
  );

  it('reports compile time of the largest page from a cold cache', async () => {
    clearLabPageCache();
    const { ms } = await renderPage(['trees', 'spells', 'level-2']);
    dump('compile--spells--level-2', { ms });
    expect(ms).toBeGreaterThan(0);
  }, 120000);
});
