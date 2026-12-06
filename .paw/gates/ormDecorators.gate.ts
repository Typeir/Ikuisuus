/**
 * ORM Decorators Gate
 *
 * @fileoverview Thin wrapper that delegates to the canonical
 * checkOrmDecorators script and adapts the result for the PAW gate system.
 *
 * @module .paw/gates/ormDecorators.gate
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-06
 */

import { runCheck } from '../../.github/scripts/checkOrmDecorators.ts';
import type { GateContext, GateResult, QualityGate } from '../healthCheckTypes';
import { adaptCheckResult } from './adaptResult.ts';

export const gate: QualityGate = {
  id: 'orm-decorators',
  name: 'ORM Decorators',
  port: 'code-quality',
  severity: 'critical',
  appliesTo: ['.ts', '.tsx'],

  async check(context: GateContext): Promise<GateResult> {
    const files = await context.targetFiles(this.appliesTo);
    const result = await runCheck({
      rootDir: context.rootDir,
      files,
      readFile: (rel) => context.readFile(rel),
    });
    return adaptCheckResult(this.id, result);
  },
};
