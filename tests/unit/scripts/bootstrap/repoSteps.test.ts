/**
 * @fileoverview Tests for the list of repository steps.
 *
 * @module tests/unit/scripts/bootstrap/repoSteps.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

import { describe, expect, it } from 'vitest';
import { installPrePush } from '../../../../scripts/bootstrap/installPrePush';
import { REPO_STEPS } from '../../../../scripts/bootstrap/repoSteps';
import { syncSkills } from '../../../../scripts/bootstrap/syncSkills';

describe('REPO_STEPS', () => {
  it('syncs PAW first, then copies skills and installs the hook', () => {
    expect(REPO_STEPS).toHaveLength(3);
    expect(REPO_STEPS[0].done).toBe('PAW synced');
    expect(REPO_STEPS.slice(1).map((step) => step.run)).toEqual([
      syncSkills,
      installPrePush,
    ]);
  });
});
