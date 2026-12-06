/**
 * @fileoverview Tests that every finding carries the severity its rule is documented with.
 *
 * @module tests/unit/scripts/content/findingSeverity.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { runCheck as checkAnchors } from '../../../../.github/scripts/checkAnchors';
import { runCheck as checkAntipatterns } from '../../../../.github/scripts/checkAntipatterns';
import { runCheck as checkCssAttributes } from '../../../../.github/scripts/checkDuplicateCssAttributes';
import { runCheck as checkCssSelectors } from '../../../../.github/scripts/checkDuplicateCssSelectors';
import { runCheck as checkFileLength } from '../../../../.github/scripts/checkFileLength';
import { runCheck as checkJsdocQuality } from '../../../../.github/scripts/checkJsdocQuality';
import { runCheck as checkMdxFormat } from '../../../../.github/scripts/checkMdxFormat';
import { runCheck as checkOrphanedMdxLinks } from '../../../../.github/scripts/checkOrphanedMdxLinks';
import { runCheck as checkTestGaps } from '../../../../.github/scripts/checkTestGaps';
import type { CheckResult } from '../../../../.github/scripts/health-check-types';

const REGISTRY = 'src/modules/library/presentation/components/index.tsx';
const CONTENT = 'src/content/en';

let rootDir: string;

/**
 * Writes a file below the temporary root.
 *
 * @param {string} file - Root-relative path
 * @param {string} text - Content
 * @returns {void}
 */
function write(file: string, text: string): void {
  const full = path.join(rootDir, file);
  mkdirSync(path.dirname(full), { recursive: true });
  writeFileSync(full, text);
}

/**
 * Maps the rules a result reports to their severity.
 *
 * @param {CheckResult} result - Check result
 * @returns {Record<string, string>} Severity by rule
 */
function severities(result: CheckResult): Record<string, string> {
  return Object.fromEntries(
    result.failures.map(({ rule, severity }) => [rule, severity]),
  );
}

beforeEach(() => {
  rootDir = mkdtempSync(path.join(tmpdir(), 'finding-severity-'));
  mkdirSync(path.join(rootDir, CONTENT), { recursive: true });
});

afterEach(() => rmSync(rootDir, { recursive: true, force: true }));

describe('code checks', () => {
  it('blocks every antipatterns rule', async () => {
    write(
      'src/a.ts',
      'console.log(1);\nsetTimeout(run, 4000);\nlet a: any;\nuse(a as any);\n',
    );
    const result = await checkAntipatterns({ rootDir, files: ['src/a.ts'] });
    expect(severities(result)).toEqual({
      'console-log': 'critical',
      'hardcoded-timeout': 'critical',
      'any-type': 'critical',
      'force-cast': 'critical',
    });
    expect(result).toMatchObject({ passed: false, severity: 'critical' });
  });

  it('does not read a directive for any-type as a use of any', async () => {
    write('src/a.ts', '/* paw:gate:antipatterns:any-type ignore-nextline */');
    const result = await checkAntipatterns({ rootDir, files: ['src/a.ts'] });
    expect(result.failures).toEqual([]);
  });

  it('blocks every jsdoc-quality rule', async () => {
    write(
      'src/a.tsx',
      [
        '/**',
        ' * @param name - Untyped',
        ' */',
        "const tint = '#ff0000';",
        "alert('x');",
      ].join('\n'),
    );
    const result = await checkJsdocQuality({ rootDir, files: ['src/a.tsx'] });
    expect(severities(result)).toEqual({
      'missing-file-heading-tags': 'critical',
      'typed-param-tags': 'critical',
      'no-color-literals': 'critical',
      'no-browser-dialog-calls': 'critical',
    });
  });

  it('blocks long files and missing tests', async () => {
    write('src/long.ts', 'run();\n'.repeat(2000));
    const files = ['src/long.ts'];
    expect(severities(await checkFileLength({ rootDir, files }))).toEqual({
      'max-file-length': 'critical',
    });
    expect((await checkTestGaps({ rootDir, files })).failures).toMatchObject([
      { rule: 'missing-test', severity: 'critical', indirectFix: true },
    ]);
  });

  it('reports repeated styles', async () => {
    const shadow = `box-shadow:\n    0 0 1px var(--a-long-token-name),\n    0 0 2px var(--another-long-token-name);`;
    write('src/a.scss', `.a {\n  ${shadow}\n}\n.b {\n  ${shadow}\n}\n`);
    write('src/b.scss', `.a {\n  ${shadow}\n}\n`);
    const files = ['src/a.scss', 'src/b.scss'];
    expect(severities(await checkCssAttributes({ rootDir, files }))).toEqual({
      'duplicate-css-attributes': 'warning',
    });
    expect(severities(await checkCssSelectors({ rootDir, files }))).toEqual({
      'duplicate-css-selectors': 'warning',
    });
  });
});

describe('content checks', () => {
  it('gives each mdx-format rule its documented severity', async () => {
    write(REGISTRY, 'export const components = {\n  Image,\n};\n');
    write(
      `${CONTENT}/spells/Bad_Name.mdx`,
      [
        '<img src="/full-size/a.png" />',
        '<Unknown />',
        '<Image alt="" />',
        '<p style="color: #ff0000">x</p>',
        '[link](/es/library/a)',
        '',
        '>',
        '',
      ].join('\n'),
    );
    write(`${CONTENT}/spells/two.mdx`, '# One\n\n# Two\n\n> **Two**\n');
    write(`${CONTENT}/monsters/a.sheet.mdx`, '# A\n');
    expect(severities(await checkMdxFormat({ rootDir }))).toEqual({
      'non-kebab-filename': 'critical',
      'fullsize-image-path': 'critical',
      'raw-img-tag': 'critical',
      'unregistered-component': 'critical',
      'color-literal-in-mdx': 'critical',
      'monster-sheet-missing-stat-table': 'critical',
      'missing-h1': 'warning',
      'multiple-h1': 'warning',
      'hardcoded-locale-path': 'warning',
      'empty-blockquote': 'warning',
      'missing-alt-text': 'warning',
      'monster-sheet-missing-cr': 'warning',
      'spell-missing-blockquote-stat-block': 'warning',
    });
  });

  it('reports dead library links', async () => {
    write(`${CONTENT}/rules/main.mdx`, '# Rules\n\n[a](/en/library/rules/no)\n');
    expect(severities(await checkOrphanedMdxLinks({ rootDir }))).toEqual({
      'missing-library-link-target': 'warning',
    });
  });

  it('reports anchors without a rendered section', async () => {
    const page = `${CONTENT}/character-creation/bloodlines/elf`;
    write(`${page}.bloodline.mdx`, '# Elf\n');
    write(
      `${page}.metadata.json`,
      JSON.stringify({ features: [{ anchor: 'not-on-the-page' }] }),
    );
    const result = await checkAnchors({ rootDir });
    expect(result.severity).toBe('warning');
    expect(severities(result)).toEqual({ 'anchor-unrendered': 'warning' });
  });
});
