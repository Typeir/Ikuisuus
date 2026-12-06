/**
 * @fileoverview Tests for the stylesheet colors check and its gate.
 *
 * @module tests/unit/scripts/content/checkStylesheetColors.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

import { describe, expect, it } from 'vitest';
import { runCheck } from '../../../../.github/scripts/checkStylesheetColors';
import { gate } from '../../../../.paw/gates/stylesheetColors.gate';

const FILES: Record<string, string> = {
  'src/a.module.scss': '.a {\n  color: #fff;\n}',
  'src/b.module.scss': '.b { color: var(--color-text); }',
  'src/styles/_mixins.scss': '@mixin m { color: red; }',
  'src/styles/globals/_palette-dark.scss':
    "/* Dark */\nhtml[data-theme='dark'] {\n  --color-bg: #000;\n  @media print {\n    --color-bg: white;\n  }\n}\n",
  'src/styles/globals/_tokens.scss': ':root { --color-bg: #000; }',
  'src/modules/x/_palette-x.scss':
    "@use 'mixins' as *;\n.x {\n  --x-text: #111;\n  color: var(--x-text);\n  @include ring;\n}",
};

describe('checkStylesheetColors', () => {
  it('allows literals only as custom properties of palette files', async () => {
    const result = await runCheck({
      files: Object.keys(FILES),
      readFile: async (file) => FILES[file],
    });
    expect(result).toMatchObject({ passed: false, severity: 'critical' });
    expect(
      result.failures.map(({ file, line, rule }) => `${file}:${line} ${rule}`),
    ).toEqual([
      'src/a.module.scss:2 no-stylesheet-colors',
      'src/styles/_mixins.scss:1 no-stylesheet-colors',
      'src/styles/globals/_tokens.scss:1 no-stylesheet-colors',
      'src/modules/x/_palette-x.scss:1 palette-custom-properties-only',
      'src/modules/x/_palette-x.scss:4 palette-custom-properties-only',
      'src/modules/x/_palette-x.scss:5 palette-custom-properties-only',
    ]);
  });

  it('reports through the gate', async () => {
    const result = await gate.check({
      rootDir: '/repo',
      mode: 'changed-only',
      changedFiles: null,
      staged: false,
      targetFiles: async () => ['src/a.module.scss'],
      readFile: async (file) => FILES[file],
      git: () => '',
    });
    expect(result).toMatchObject({
      gate: 'stylesheet-colors',
      passed: false,
      severity: 'critical',
    });
  });
});
