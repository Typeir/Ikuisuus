/**
 * Source Comments Gate
 *
 * @fileoverview Delegates to checkSourceComments and adapts the result for the PAW gate system.
 *
 * @module .paw/gates/sourceComments.gate
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-06
 */

import { runCheck } from '../../.github/scripts/checkSourceComments.ts';
import type { GateContext, GateResult, QualityGate } from '../healthCheckTypes';
import { adaptCheckResult } from './adaptResult.ts';

export const gate: QualityGate = {
  id: 'source-comments',
  name: 'Source Comments',
  port: 'code-quality',
  severity: 'critical',
  appliesTo: [
    '.ts',
    '.tsx',
    '.mts',
    '.cts',
    '.js',
    '.jsx',
    '.mjs',
    '.cjs',
    '.scss',
    '.sass',
    '.css',
  ],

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
