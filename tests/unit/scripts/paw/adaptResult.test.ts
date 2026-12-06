/**
 * @fileoverview Tests for the gate result adapter.
 *
 * @module tests/unit/scripts/paw/adaptResult.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

import { describe, expect, it } from 'vitest';
import type {
  CheckFailure,
  CheckResult,
} from '../../../../.github/scripts/health-check-types';
import { adaptCheckResult } from '../../../../.paw/gates/adaptResult';

/**
 * Builds a failure with the given severity.
 *
 * @param {CheckFailure['severity']} severity - Severity of the failure.
 * @returns {CheckFailure} Failure on a fixed file.
 */
const failure = (severity: CheckFailure['severity']): CheckFailure => ({
  file: 'src/a.ts',
  line: 3,
  rule: `rule-${severity ?? 'none'}`,
  message: 'message',
  severity,
});

/**
 * Builds a critical check result over the given failures.
 *
 * @param {CheckFailure[]} failures - Failures in the result.
 * @param {Record<string, number>} [stats] - Script statistics.
 * @returns {CheckResult} Check result.
 */
const checkResult = (
  failures: CheckFailure[],
  stats: Record<string, number> = {},
): CheckResult => ({
  check: 'probe',
  severity: 'critical',
  passed: false,
  failures,
  stats,
});

describe('adaptCheckResult', () => {
  it('drops info failures and keeps the rest', () => {
    const { findings } = adaptCheckResult(
      'probe',
      checkResult([
        failure('critical'),
        failure('info'),
        failure('warning'),
        failure(undefined),
      ]),
    );
    expect(findings.map((finding) => finding.rule)).toEqual([
      'rule-critical',
      'rule-warning',
      'rule-none',
    ]);
  });

  it('carries the verdict and reads either statistics spelling', () => {
    const snake = adaptCheckResult(
      'probe',
      checkResult([], { total_files_checked: 4, violations_found: 2 }),
    );
    const camel = adaptCheckResult(
      'probe',
      checkResult([], { totalFilesChecked: 4, violationsFound: 2 }),
    );
    expect(snake).toEqual(camel);
    expect(snake).toMatchObject({
      gate: 'probe',
      passed: false,
      severity: 'critical',
      stats: { filesChecked: 4, findingsCount: 2 },
    });
  });
});
