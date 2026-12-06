/**
 * @fileoverview Tests which files the comment length budget covers.
 *
 * @module tests/unit/scripts/utils/comments/lengthBudget.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

import { describe, expect, it } from 'vitest';
import { isBudgeted } from '../../../../../scripts/utils/comments/lengthBudget.mjs';

describe('isBudgeted', () => {
  it('exempts the world sim and its tests', () => {
    expect(isBudgeted('src/modules/world-sim/infrastructure/three-js/SceneManager.ts')).toBe(false);
    expect(isBudgeted('src/modules/world-sim/presentation/overlay/overlay.module.scss')).toBe(false);
    expect(
      isBudgeted('tests/unit/src/modules/world-sim/domain/celestials/OrbitalMechanics.test.ts'),
    ).toBe(false);
    expect(isBudgeted('src/lib/components/worldSim/data/registry.ts')).toBe(false);
  });

  it('exempts the content submodule', () => {
    expect(isBudgeted('src/content/en/spells/fireball.tsx')).toBe(false);
  });

  it('covers every other source file and stylesheet', () => {
    expect(isBudgeted('src/modules/library/domain/costMark.ts')).toBe(true);
    expect(isBudgeted('src/app/[locale]/globals.scss')).toBe(true);
    expect(isBudgeted('messages/en/worldSim.json')).toBe(false);
    expect(isBudgeted('src/lib/utils/worldSimHelpers.ts')).toBe(true);
  });
});
