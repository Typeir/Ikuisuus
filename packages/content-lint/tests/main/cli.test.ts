/**
 * @fileoverview Tests arguments, exit codes, filters and fixes of the command
 * line.
 * @module tests/main/cli.test
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { parseArguments, run } from '../../src/main/cli.ts';
import { diskProject } from '../helpers/fixture.ts';

/** Probe file with one error, one fixable error and one suggestion. */
const PROBE = { 'en/spells/probe.spell.mdx': 'It is stunned by [# kw:stunned #] and [% 2d6 magical %].\n' };

describe('cli', () => {
  afterEach(() => vi.restoreAllMocks());

  it('parses flags and paths', () => {
    expect(parseArguments(['--fix', '--quiet', '--level', 'hint', '--rule', 'link/dead', '--project', 'p', 'a.mdx'])).toEqual({ project: 'p', level: 'hint', fix: true, quiet: true, rules: ['link/dead'], paths: ['a.mdx'] });
  });

  it('exits 1 on errors, prints them, and exits 2 outside a project', () => {
    const log = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const root = diskProject(PROBE);
    expect(run(['--project', root])).toBe(1);
    expect(log.mock.calls.flat().join('')).toContain('probe.spell.mdx:1:18 error keyword/unresolved');
    expect(run(['--project', join(root, '..')])).toBe(2);
  });

  it('limits the report to a path and to a rule', () => {
    const log = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
    const root = diskProject(PROBE);
    expect(run(['--project', root, join(root, 'content', 'en', 'rules')])).toBe(0);
    expect(run(['--project', root, '--rule', 'dice/damage-type', '--quiet'])).toBe(1);
    expect(log.mock.calls.flat().join('')).not.toContain('keyword/unresolved');
  });

  it('writes fixes and leaves what has no fix', () => {
    vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
    const root = diskProject(PROBE);
    expect(run(['--project', root, '--fix', '--level', 'hint'])).toBe(1);
    expect(readFileSync(join(root, 'content', 'en', 'spells', 'probe.spell.mdx'), 'utf8')).toBe('It is [# kw:condition:stunned #] by [# kw:condition:stunned #] and [% 2d6 magical %].\n');
  });
});
