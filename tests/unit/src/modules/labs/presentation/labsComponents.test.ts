/**
 * @fileoverview Unit tests for the labs MDX component map.
 *
 * @module tests/unit/src/modules/labs/presentation/labsComponents.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { economyComponents } from '@/modules/labs-economy/presentation/economyComponents';
import { treesComponents } from '@/modules/labs-trees/presentation/treesComponents';
import { labsComponents } from '@/modules/labs/presentation/labsComponents';
import { proseComponents } from '@/modules/labs/presentation/prose/Prose';
import libraryComponents from '@/modules/library/presentation/components';
import { describe, expect, it } from 'vitest';

describe('labsComponents', () => {
  it('carries every library component, so the shared plugins can render', () => {
    for (const [name, component] of Object.entries(libraryComponents)) {
      expect(labsComponents[name], name).toBe(component);
    }
  });

  it('gives each name one owner among the library, the prose and the two labs', () => {
    const names = [
      libraryComponents,
      proseComponents,
      economyComponents,
      treesComponents,
    ].flatMap((map) => Object.keys(map));
    expect(names.filter((name, at) => names.indexOf(name) !== at)).toEqual([]);
  });

  it('maps each name to a component', () => {
    for (const [name, component] of Object.entries(labsComponents)) {
      expect(component, name).toBeTruthy();
    }
  });
});
