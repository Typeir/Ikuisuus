/**
 * @fileoverview TreeVocation tests
 * @description Compares the header, cards and flags of every vocation with the artifact text before the picker.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/vocation/TreeVocation
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { PAGE_DATA } from '@tests/fixtures/labs-trees/corpus';
import { readFixture } from '@tests/fixtures/labs-trees/harness';
import { VOCATION_COPY } from '@/modules/labs-trees/presentation/copy/treesCopy';
import { resetTreesStore } from '@/modules/labs-trees/presentation/state/treesStore';
import { TreeVocation } from '@/modules/labs-trees/presentation/components/vocation/TreeVocation';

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

const squash = (s: string): string => s.replace(/\s+/g, '');
const PICKER_START = squash(VOCATION_COPY.mode[0][1]);
const headOf = (s: string): string => squash(s).split(PICKER_START)[0];

describe('TreeVocation', () => {
  beforeAll(() => {
    Element.prototype.scrollTo = vi.fn();
  });

  beforeEach(() => {
    resetTreesStore();
  });

  it.each(PAGE_DATA.vocations.map((v) => v.slug))(
    'matches the artifact text before the picker for %s',
    (slug) => {
      const golden = readFixture<{ text: string }>(`ui/route-${slug}.json`);
      const { container } = render(<TreeVocation slug={slug} />);
      expect(headOf(container.textContent ?? '')).toBe(headOf(golden.text));
    },
  );

  it('renders the workbench for a vocation with trees and nothing for an unknown slug', () => {
    const withTrees = render(<TreeVocation slug='bard' />);
    expect(
      withTrees.container.querySelectorAll('[data-id]').length,
    ).toBeGreaterThan(0);
    const unknown = render(<TreeVocation slug='nobody' />);
    expect(unknown.container.innerHTML).toBe('');
  });

  it.each([
    [[], 'No candidate yet.'],
    [
      [{ group: 'Test-Group', why: 'test aspect reason' }],
      'ClaudeTest-Group test aspect reason',
    ],
  ])('renders the aspect card for %j', (aspects, shown) => {
    const real = corpus.load();
    corpus.load.mockReturnValueOnce({
      ...real,
      vocations: real.vocations.map((v) =>
        v.slug === 'bard' ? { ...v, aspects } : v,
      ),
    });
    const { container } = render(<TreeVocation slug='bard' />);
    expect(container.textContent).toContain(`Aspect candidates${shown}`);
  });
});
