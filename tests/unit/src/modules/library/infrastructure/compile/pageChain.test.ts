/**
 * @fileoverview Tests the shared plugin chain.
 *
 * @module tests/unit/src/modules/library/infrastructure/compile/pageChain.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import remarkKeyword from '@/lib/md/remarkKeyword';
import remarkUnit from '@/lib/md/remarkUnit';
import { createPageChain } from '@/modules/library/infrastructure/compile/pageChain';
import type { Pluggable } from 'unified';
import { describe, expect, it } from 'vitest';

/**
 * Plugin of a list entry.
 *
 * @param {Pluggable} entry - Plugin, alone or with options
 * @returns {unknown} The plugin
 */
function pluginOf(entry: Pluggable): unknown {
  return Array.isArray(entry) ? entry[0] : entry;
}

describe('createPageChain', () => {
  it('puts readers after the shortcodes and before the keywords', () => {
    const reader = () => undefined;
    const names = createPageChain({
      locale: 'en',
      readers: [reader],
    }).remarkPlugins.map(pluginOf);
    expect(names.indexOf(reader)).toBe(names.indexOf(remarkUnit) + 1);
    expect(names.indexOf(remarkKeyword)).toBe(names.indexOf(reader) + 1);
  });

  it('gives a page and a reader the same plugins', () => {
    const page = createPageChain({ locale: 'en' });
    const reader = () => undefined;
    const read = createPageChain({ locale: 'en', readers: [reader] });
    expect(
      read.remarkPlugins.map(pluginOf).filter((plugin) => plugin !== reader),
    ).toEqual(page.remarkPlugins.map(pluginOf));
    expect(read.rehypePlugins.map(pluginOf)).toEqual(
      page.rehypePlugins.map(pluginOf),
    );
  });
});
