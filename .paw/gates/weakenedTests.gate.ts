/**
 * Weakened Tests Gate
 *
 * @fileoverview Thin wrapper that delegates to the canonical
 * checkWeakenedTests script and adapts the result for the PAW gate system.
 *
 * @module .paw/gates/weakenedTests.gate
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-06
 */

import { runCheck } from '../../.github/scripts/checkWeakenedTests.ts';
import type { GateContext, GateResult, QualityGate } from '../healthCheckTypes';
import { adaptCheckResult } from './adaptResult.ts';

export const gate: QualityGate = {
  id: 'weakened-tests',
  name: 'Weakened Tests',
  port: 'test-coverage',
  severity: 'critical',
  appliesTo: ['.ts', '.tsx', '.js', '.mjs'],
  everyFile: true,
  deletions: true,
  noDirectives: true,
  approvable: true,

  async check(context: GateContext): Promise<GateResult> {
    if (!context.staged) {
      return {
        gate: this.id,
        passed: true,
        severity: 'info',
        findings: [],
        stats: { filesChecked: 0, findingsCount: 0, durationMs: 0 },
      };
    }
    const result = await runCheck({ git: (command) => context.git(command) });
    return adaptCheckResult(this.id, result);
  },
};
