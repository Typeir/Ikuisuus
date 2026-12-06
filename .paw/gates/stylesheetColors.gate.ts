/**
 * Stylesheet Colors Gate
 *
 * @fileoverview Thin wrapper that delegates to the canonical
 * checkStylesheetColors script and adapts the result for the PAW gate system.
 *
 * @module .paw/gates/stylesheetColors.gate
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-06
 */

import { runCheck } from '../../.github/scripts/checkStylesheetColors.ts';
import type { GateContext, GateResult, QualityGate } from '../healthCheckTypes';
import { adaptCheckResult } from './adaptResult.ts';

export const gate: QualityGate = {
  id: 'stylesheet-colors',
  name: 'Stylesheet Colors',
  port: 'code-quality',
  severity: 'critical',
  appliesTo: ['.scss', '.css'],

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
