/**
 * @fileoverview Tests listing, path mapping and registry refresh of the disk
 * workspace.
 * @module tests/adapters/workspace.test
 */
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { loadConfig } from '../../src/adapters/config.ts';
import { listContentFiles, openWorkspace } from '../../src/adapters/workspace.ts';
import { diskProject } from '../helpers/fixture.ts';

/** Probe file with one error, one fixable error and one suggestion. */
const PROBE = { 'en/spells/probe.spell.mdx': 'It is stunned by [# kw:stunned #] and [% 2d6 magical %].\n' };

describe('workspace', () => {
  it('lists content files and maps paths both ways', () => {
    const root = diskProject(PROBE);
    const workspace = openWorkspace(loadConfig(root));
    expect(listContentFiles(join(root, 'content'))).toHaveLength(4);
    expect(workspace.toContentPath(join(root, 'content', 'en', 'spells', 'fly.spell.mdx'))).toBe('en/spells/fly.spell.mdx');
    expect(workspace.toContentPath(join(root, 'vocabulary.json'))).toBeNull();
    expect(workspace.toContentPath(workspace.toAbsolutePath('en/spells/fly.spell.mdx'))).toBe('en/spells/fly.spell.mdx');
  });

  it('rebuilds the registry when a defining file changes or goes away', () => {
    const workspace = openWorkspace(loadConfig(diskProject(PROBE)));
    const unresolved = (): number => workspace.lint('en/spells/probe.spell.mdx').filter((diagnostic) => diagnostic.ruleId === 'keyword/unresolved').length;
    expect(unresolved()).toBe(1);
    workspace.update('en/rules/extra.rule.mdx', '---\nkeywords:\n  - stunned\n---\n\n## Stunned\n');
    expect(unresolved()).toBe(0);
    workspace.remove('en/rules/extra.rule.mdx');
    expect(unresolved()).toBe(1);
    expect(workspace.lint('en/none.mdx')).toEqual([]);
  });
});
