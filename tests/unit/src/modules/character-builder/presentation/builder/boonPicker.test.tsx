/**
 * @fileoverview BoonPicker Unit Tests
 * @description Tests for the BoonPicker component.
 *
 * @module tests/unit/src/modules/character-builder/presentation/builder/boonPicker.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-05-08
 */

import { BoonPicker } from '@/modules/character-builder/presentation/builder/boonPicker';
import type { CharacterShard } from '@/lib/types/character';
import { render as baseRender, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { SWRConfig } from 'swr';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let swrCache: Map<unknown, unknown>;
const wrapper = ({ children }: { children: React.ReactNode }) =>
  React.createElement(
    SWRConfig,
    {
      value: {
        provider: () => swrCache,
        dedupingInterval: 0,
        shouldRetryOnError: false,
      },
    },
    children,
  );

const render = (
  ui: React.ReactElement,
  options?: Parameters<typeof baseRender>[1],
) => baseRender(ui, { ...options, wrapper });

const MOCK_BLOODLINES = [
  {
    slug: 'empyrean',
    title: 'Empyrean',
    file: 'src/content/en/character-creation/bloodlines/empyrean.bloodline.mdx',
    boonBudget: 10,
    boons: [
      {
        name: 'Extended Reach',
        bpLabel: '3 BP',
        bpValue: 3,
        sortOrder: 0,
        tags: [],
      },
      {
        name: 'Featherfall',
        bpLabel: '2 BP',
        bpValue: 2,
        sortOrder: 1,
        tags: [],
      },
    ],
  },
];

const MOCK_SUBOPT = [
  {
    slug: 'silent-one',
    title: 'Silent One',
    file: 'src/content/en/character-creation/bloodlines/silent-one.bloodline.mdx',
    boonBudget: 10,
    boons: [
      {
        name: 'Frame',
        bpLabel: 'Variable BP - Choose One',
        subOptions: [
          { name: 'Powerful Build', bpValue: 1 },
          { name: 'Large Frame', bpValue: 3 },
        ],
        subOptionMode: 'choose-one',
        sortOrder: 0,
        tags: [],
      },
      {
        name: 'Vision',
        bpLabel: 'Variable - Pick Any Combination',
        subOptions: [
          { name: 'Darkvision', bpValue: 1 },
          { name: 'Truesight', bpValue: 5 },
        ],
        subOptionMode: 'pick-any',
        sortOrder: 1,
        tags: [],
      },
    ],
  },
];

const mockFetch = vi.fn<Parameters<typeof fetch>, ReturnType<typeof fetch>>();

beforeEach(() => {
  swrCache = new Map();
  vi.stubGlobal('fetch', mockFetch);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('BoonPicker', () => {
  it('shows loading state initially', () => {
    mockFetch.mockReturnValueOnce(new Promise(() => {}));
    render(
      <BoonPicker
        bloodlineSlug='empyrean'
        selectedBoons={[]}
        boonBudget={10}
        onToggle={vi.fn()}
      />,
    );
    expect(
      document.querySelectorAll('[class*="skeleton"]').length,
    ).toBeGreaterThan(0);
  });

  it('renders boon cards after fetch', async () => {
    mockFetch.mockResolvedValueOnce(
      new Response(JSON.stringify(MOCK_BLOODLINES), { status: 200 }),
    );
    render(
      <BoonPicker
        bloodlineSlug='empyrean'
        selectedBoons={[]}
        boonBudget={10}
        onToggle={vi.fn()}
      />,
    );
    await waitFor(() => {
      expect(screen.getByText('Extended Reach')).toBeTruthy();
      expect(screen.getByText('Featherfall')).toBeTruthy();
    });
  });

  it('shows BP cost badges', async () => {
    mockFetch.mockResolvedValueOnce(
      new Response(JSON.stringify(MOCK_BLOODLINES), { status: 200 }),
    );
    render(
      <BoonPicker
        bloodlineSlug='empyrean'
        selectedBoons={[]}
        boonBudget={10}
        onToggle={vi.fn()}
      />,
    );
    await waitFor(() => {
      expect(screen.getByText('3 bpUnit')).toBeTruthy();
    });
  });

  it('calls onToggle with new shard when a boon is selected', async () => {
    mockFetch.mockResolvedValueOnce(
      new Response(JSON.stringify(MOCK_BLOODLINES), { status: 200 }),
    );
    mockFetch.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          shardType: 'bloodline',
          shards: [
            {
              id: 'extended-reach',
              key: 'extended-reach',
              heading: 'Extended Reach',
              source: 'Your unarmed strikes gain +5 ft. reach.',
              href: 'library/x#extended-reach',
            },
          ],
          keywordShards: [],
          resolutions: {},
        }),
        { status: 200 },
      ),
    );
    const onToggle = vi.fn();
    render(
      <BoonPicker
        bloodlineSlug='empyrean'
        selectedBoons={[]}
        boonBudget={10}
        onToggle={onToggle}
      />,
    );
    await waitFor(() => screen.getByText('Extended Reach'));
    await userEvent.click(
      screen.getByRole('button', { name: /Extended Reach/i }),
    );
    expect(onToggle).toHaveBeenCalledOnce();
    const newBoons = onToggle.mock.calls[0][0] as CharacterShard[];
    expect(newBoons[0].heading).toBe('Extended Reach');
    expect(newBoons[0].key).toBe('extended-reach');
    expect(newBoons[0].bpCost).toBe(3);
    expect(newBoons[0].cachedText).toBe(
      'Your unarmed strikes gain +5 ft. reach.',
    );
  });

  it('calls onToggle removing shard when a selected boon is clicked', async () => {
    mockFetch.mockResolvedValueOnce(
      new Response(JSON.stringify(MOCK_BLOODLINES), { status: 200 }),
    );
    const existing: CharacterShard = {
      id: 'empyrean::Extended Reach',
      sourceFile: 'empyrean',
      heading: 'Extended Reach',
      category: 'boon',
      bpCost: 3,
    };
    const onToggle = vi.fn();
    render(
      <BoonPicker
        bloodlineSlug='empyrean'
        selectedBoons={[existing]}
        boonBudget={10}
        onToggle={onToggle}
      />,
    );
    await waitFor(() => screen.getByText('Extended Reach'));
    await userEvent.click(
      screen.getByRole('button', { name: /Extended Reach/i }),
    );
    expect(onToggle).toHaveBeenCalledOnce();
    const newBoons = onToggle.mock.calls[0][0] as CharacterShard[];
    expect(newBoons).toHaveLength(0);
  });

  it('shows budget meter with spent/total', async () => {
    mockFetch.mockResolvedValueOnce(
      new Response(JSON.stringify(MOCK_BLOODLINES), { status: 200 }),
    );
    const selected: CharacterShard[] = [
      {
        id: '1',
        sourceFile: 'f.mdx',
        heading: 'Extended Reach',
        category: 'boon',
        bpCost: 3,
      },
    ];
    render(
      <BoonPicker
        bloodlineSlug='empyrean'
        selectedBoons={selected}
        boonBudget={10}
        onToggle={vi.fn()}
      />,
    );
    await waitFor(() => {
      expect(screen.getByText('bpFormat')).toBeTruthy();
    });
  });

  it('shows error message on fetch failure', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Network error'));
    render(
      <BoonPicker
        bloodlineSlug='empyrean'
        selectedBoons={[]}
        boonBudget={10}
        onToggle={vi.fn()}
      />,
    );
    await waitFor(() => {
      expect(screen.getByText('Network error')).toBeTruthy();
    });
  });

  it('expanding a boon via chevron does not call onToggle (select and expand are independent)', async () => {
    mockFetch.mockResolvedValueOnce(
      new Response(JSON.stringify(MOCK_BLOODLINES), { status: 200 }),
    );
    const onToggle = vi.fn();
    render(
      <BoonPicker
        bloodlineSlug='empyrean'
        selectedBoons={[]}
        boonBudget={10}
        onToggle={onToggle}
      />,
    );
    await waitFor(() => screen.getByText('Extended Reach'));
    const expandBtn = screen.getAllByRole('button', {
      name: /shardExpandAria/i,
    })[0];
    await userEvent.click(expandBtn);
    expect(onToggle).not.toHaveBeenCalled();
    expect(expandBtn).toHaveAttribute('aria-expanded', 'true');
  });

  it('selecting a boon does not expand the row', async () => {
    mockFetch.mockResolvedValueOnce(
      new Response(JSON.stringify(MOCK_BLOODLINES), { status: 200 }),
    );
    mockFetch.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          shardType: 'bloodline',
          shards: [
            {
              id: 'extended-reach',
              key: 'Extended Reach',
              heading: 'Extended Reach',
              source: 'body',
              href: 'library/x#extended-reach',
            },
          ],
          keywordShards: [],
          resolutions: {},
        }),
        { status: 200 },
      ),
    );
    render(
      <BoonPicker
        bloodlineSlug='empyrean'
        selectedBoons={[]}
        boonBudget={10}
        onToggle={vi.fn()}
      />,
    );
    await waitFor(() => screen.getByText('Extended Reach'));
    await userEvent.click(
      screen.getByRole('button', { name: /Extended Reach/i }),
    );
    const expandBtns = screen.getAllByRole('button', {
      name: /shardExpandAria/i,
    });
    expect(expandBtns[0]).toHaveAttribute('aria-expanded', 'false');
  });

  it('selecting a choose-one sub-option creates a shard with that option cost', async () => {
    mockFetch.mockResolvedValueOnce(
      new Response(JSON.stringify(MOCK_SUBOPT), { status: 200 }),
    );
    const onToggle = vi.fn();
    render(
      <BoonPicker
        bloodlineSlug='silent-one'
        selectedBoons={[]}
        boonBudget={10}
        onToggle={onToggle}
      />,
    );
    await waitFor(() => screen.getByText('Frame'));
    await userEvent.click(screen.getByRole('radio', { name: /Large Frame/i }));
    expect(onToggle).toHaveBeenCalledOnce();
    const shards = onToggle.mock.calls[0][0] as CharacterShard[];
    expect(shards[0].heading).toBe('Frame');
    expect(shards[0].selectedSubOptions).toEqual(['Large Frame']);
    expect(shards[0].bpCost).toBe(3);
  });

  it('pick-any sub-options accumulate and sum into bpCost', async () => {
    mockFetch.mockResolvedValueOnce(
      new Response(JSON.stringify(MOCK_SUBOPT), { status: 200 }),
    );
    const existing: CharacterShard = {
      id: 'silent-one::Vision',
      sourceFile: 'x',
      heading: 'Vision',
      category: 'boon',
      bpCost: 1,
      selectedSubOptions: ['Darkvision'],
    };
    const onToggle = vi.fn();
    render(
      <BoonPicker
        bloodlineSlug='silent-one'
        selectedBoons={[existing]}
        boonBudget={10}
        onToggle={onToggle}
      />,
    );
    await waitFor(() => screen.getByText('Vision'));
    await userEvent.click(screen.getByRole('checkbox', { name: /Truesight/i }));
    expect(onToggle).toHaveBeenCalledOnce();
    const shards = onToggle.mock.calls[0][0] as CharacterShard[];
    const vision = shards.find((s) => s.heading === 'Vision');
    expect(vision?.selectedSubOptions).toEqual(['Darkvision', 'Truesight']);
    expect(vision?.bpCost).toBe(6);
  });

  it('does not select a variable boon via the top toggle (a sub-option must be picked)', async () => {
    mockFetch.mockResolvedValueOnce(
      new Response(JSON.stringify(MOCK_SUBOPT), { status: 200 }),
    );
    const onToggle = vi.fn();
    render(
      <BoonPicker
        bloodlineSlug='silent-one'
        selectedBoons={[]}
        boonBudget={10}
        onToggle={onToggle}
      />,
    );
    await waitFor(() => screen.getByText('Frame'));
    await userEvent.click(screen.getByRole('button', { name: /Frame/i }));
    expect(onToggle).not.toHaveBeenCalled();
  });
});
