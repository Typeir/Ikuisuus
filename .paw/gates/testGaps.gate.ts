/**
 * Test Gaps Gate
 *
 * @fileoverview Thin wrapper that delegates to the canonical check-test-gaps
 * script and adapts the result for the PAW gate system.
 *
 * @module .paw/gates/test-gaps.gate
 * @author Typeir
 * @version 2.0.0
 * @since 3.0.0
 */

import { runCheck } from '../../.github/scripts/checkTestGaps.ts';
import type { GateContext, GateResult, QualityGate } from '../healthCheckTypes';
import { adaptCheckResult } from './adaptResult.ts';

/**
 * Path of a mirrored test, with the source path less its extension captured.
 */
const MIRRORED_TEST = /^tests\/(?:unit|integration)\/(.+)\.test\.tsx?$/;

/**
 * Source files a mirrored test covers.
 *
 * @param {string} path - Edited file, project-relative with forward slashes.
 * @returns {readonly string[]} Both source candidates of a mirrored test; empty for any other path.
 */
function mirroredSources(path: string): readonly string[] {
  const base = MIRRORED_TEST.exec(path)?.[1];
  return base === undefined ? [] : [`${base}.ts`, `${base}.tsx`];
}

export const gate: QualityGate = {
  id: 'test-gaps',
  name: 'Test Coverage Gaps',
  port: 'test-coverage',
  severity: 'critical',
  appliesTo: ['.ts', '.tsx'],
  related: mirroredSources,

  async check(context: GateContext): Promise<GateResult> {
    const files = await context.targetFiles(this.appliesTo);
    const result = await runCheck({
      rootDir: context.rootDir,
      files,
    });
    return adaptCheckResult(this.id, result);
  },
};
