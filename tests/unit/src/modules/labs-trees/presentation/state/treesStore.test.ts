/**
 * @fileoverview trees store tests
 * @description Checks stored costs, updates, listeners and the server snapshot.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/state/treesStore
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { act, renderHook } from '@testing-library/react';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DEFAULT_KNOBS } from '@/modules/labs-trees/domain/spells/model';
import {
  COSTS_KEY,
  resetTreesStore,
  updateTreesStore,
  useTreesStore,
} from '@/modules/labs-trees/presentation/state/treesStore';

beforeEach(() => {
  window.localStorage.clear();
  resetTreesStore();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useTreesStore', () => {
  it('loads stored costs once and keeps state across hooks', () => {
    window.localStorage.setItem(COSTS_KEY, JSON.stringify({ a: 3 }));
    const first = renderHook(() => useTreesStore());
    expect(first.result.current[0].trees.costs).toEqual({ a: 3 });
    act(() => {
      first.result.current[1]((s) => ({
        ...s,
        knobs: { ...s.knobs, base: 5 },
      }));
    });
    const second = renderHook(() => useTreesStore());
    expect(second.result.current[0].knobs.base).toBe(5);
    expect(first.result.current[0].knobs.base).toBe(5);
    first.unmount();
    second.unmount();
  });

  it('stores changed costs and leaves storage alone otherwise', () => {
    const set = vi.spyOn(Storage.prototype, 'setItem');
    act(() =>
      updateTreesStore((s) => ({ ...s, knobs: { ...s.knobs, q: 'x' } })),
    );
    expect(set).not.toHaveBeenCalled();
    act(() =>
      updateTreesStore((s) => ({
        ...s,
        trees: { ...s.trees, costs: { b: 1 } },
      })),
    );
    expect(window.localStorage.getItem(COSTS_KEY)).toBe('{"b":1}');
  });

  it('survives storage that throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const { result } = renderHook(() => useTreesStore());
    expect(result.current[0].trees.costs).toEqual({});
    expect(() =>
      act(() =>
        updateTreesStore((s) => ({
          ...s,
          trees: { ...s.trees, costs: { c: 2 } },
        })),
      ),
    ).not.toThrow();
  });

  it('notifies mounted hooks when the store resets', () => {
    const { result, unmount } = renderHook(() => useTreesStore());
    act(() =>
      updateTreesStore((s) => ({ ...s, knobs: { ...s.knobs, base: 7 } })),
    );
    expect(result.current[0].knobs.base).toBe(7);
    act(() => resetTreesStore());
    expect(result.current[0].knobs).toEqual(DEFAULT_KNOBS);
    unmount();
  });

  it('renders the initial state on the server', () => {
    window.localStorage.setItem(COSTS_KEY, JSON.stringify({ a: 3 }));
    const Probe = (): React.ReactElement =>
      createElement(
        'span',
        null,
        Object.keys(useTreesStore()[0].trees.costs).length,
      );
    expect(renderToString(createElement(Probe))).toBe('<span>0</span>');
  });
});
