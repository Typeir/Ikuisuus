/**
 * @fileoverview TreesFinding tests
 * @description Compares each finding with the text of the artifact's Findings page.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/prose/TreesFinding
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { readFixture } from '@tests/fixtures/labs-trees/harness';
import {
  type FindingKey,
  TreesFinding,
} from '@/modules/labs-trees/presentation/components/prose/TreesFinding';

vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children }: React.ComponentProps<'a'>) => (
    <a href={href}>{children}</a>
  ),
}));

const corpus = vi.hoisted(() => ({
  load: vi.fn<
    typeof import('@/modules/labs-trees/infrastructure/treesSource').loadTreesCorpus
  >(),
}));

vi.mock(
  '@/modules/labs-trees/infrastructure/treesSource',
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import('@/modules/labs-trees/infrastructure/treesSource')
      >();
    corpus.load.mockImplementation(actual.loadTreesCorpus);
    return { ...actual, loadTreesCorpus: corpus.load };
  },
);

const paras = readFixture<{
  'findings-max': { paras: string[]; stuckItems: string[] };
}>('trees-pages.golden.json')['findings-max'];

const text = (of: FindingKey, extra: Record<string, string> = {}): string =>
  render(<TreesFinding of={of} {...extra} />).container.textContent ?? '';

describe('TreesFinding', () => {
  it('renders counts and lists the artifact prose quotes', () => {
    expect(paras.paras[0]).toContain(
      ` ${text('oneBuildCount')} specialisations`,
    );
    expect(paras.paras[0]).toContain(
      `Only ${text('manyBuildsCount')} reach three or more: ${text('manyBuilds')}.`,
    );
    expect(paras.paras[1]).toMatch(new RegExp(`^${text('shortCount')} trees`));
    expect(paras.paras[3]).toContain(
      `Warrior from 1 build per tree to ${text('anyTree', { vocation: 'warrior' })},`,
    );
    expect(paras.paras[4]).toContain(
      `${text('looseCapstones')} of ${text('capstones')} last-level`,
    );
    expect(paras.paras[4]).toContain(`chained are ${text('chained')}.`);
    expect(paras.paras[5]).toContain(
      `specialisations in ${text('extendedAssault')}.`,
    );
  });

  it('lists the trees short of picks with a link per vocation', () => {
    const { container } = render(<TreesFinding of='shortTrees' />);
    expect(
      [...container.querySelectorAll('li')].map((li) => li.textContent),
    ).toEqual(paras.stuckItems);
    expect(container.querySelector('a')?.getAttribute('href')).toBe(
      '/labs/trees/bard',
    );
  });

  it('renders the features beyond the picks, or the none text', () => {
    const { container } = render(
      <TreesFinding of='beyondPicks' none='None.'>
        sit above the last specialisation level, so no pick reaches them.
      </TreesFinding>,
    );
    expect(container.querySelector('p')?.textContent).toBe(paras.paras[6]);
    expect(text('anyTree', { vocation: 'nobody' })).toBe('');
  });

  it('renders the none text when no feature sits beyond the picks', () => {
    const real = corpus.load();
    corpus.load.mockReturnValueOnce({
      ...real,
      vocations: real.vocations.map((v) => ({ ...v, excluded: [] })),
    });
    const { container } = render(
      <TreesFinding of='beyondPicks' none='None.'>
        sit above the last specialisation level.
      </TreesFinding>,
    );
    expect(container.querySelector('p')?.textContent).toBe('None.');
  });
});
