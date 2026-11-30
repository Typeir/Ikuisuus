/**
 * @fileoverview Tests for the duplicate-selector check's parsing and exclusions.
 * @description Interpolation must not read as a rule, and a mixin partial must
 * stay excluded whichever path separator the platform uses.
 *
 * @module tests/unit/scripts/content/checkDuplicateCssSelectors.test
 * @version 0.1.0
 * @author Typeir
 * @since 2026-11-30
 */

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  extractSelectors,
  runCheck,
} from '../../../../.github/scripts/checkDuplicateCssSelectors';

const RULE = '.row {\n  color: red;\n  padding: 0;\n}\n';

describe('extractSelectors', () => {
  it('keeps an interpolated value inside the rule that holds it', () => {
    const selectors = extractSelectors(
      '.tail {\n  inset-block: calc(-1 * #{$ground-tail});\n  color: red;\n}\n',
    );

    expect([...selectors.keys()]).toEqual(['.tail']);
  });

  it('keeps an interpolated selector whole', () => {
    const selectors = extractSelectors(
      "&[data-mark='#{$name}'] {\n  color: red;\n}\n",
    );

    expect([...selectors.keys()]).toEqual(["&[data-mark='#($name)']"]);
  });
});

describe('runCheck', () => {
  const roots: string[] = [];

  /**
   * Builds a throwaway project holding the given stylesheets.
   *
   * @param {Record<string, string>} files - Content by path relative to the root
   * @returns {string} Root directory
   */
  function project(files: Record<string, string>): string {
    const root = mkdtempSync(path.join(tmpdir(), 'dup-css-'));
    roots.push(root);
    for (const [rel, content] of Object.entries(files)) {
      const full = path.join(root, rel);
      mkdirSync(path.dirname(full), { recursive: true });
      writeFileSync(full, content);
    }
    return root;
  }

  afterEach(() => {
    roots.splice(0).forEach((root) => rmSync(root, { recursive: true }));
  });

  it('reports a rule written in two stylesheets', async () => {
    const rootDir = project({
      'src/a.module.scss': RULE,
      'src/b.module.scss': RULE,
    });

    const result = await runCheck({ rootDir });

    expect(result.failures).toHaveLength(1);
  });

  it('leaves a mixin partial out of the scan', async () => {
    const rootDir = project({
      'src/a.module.scss': RULE,
      'src/styles/_mixins-row.scss': RULE,
    });

    const result = await runCheck({ rootDir });

    expect(result.failures).toEqual([]);
  });
});
