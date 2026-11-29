/**
 * @fileoverview Tests configuration discovery and loading.
 * @module tests/adapters/config.test
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { findProjectRoot, loadConfig } from '../../src/adapters/config.ts';
import { DEFAULT_SETTINGS } from '../../src/domain/rule.ts';
import { diskProject } from '../helpers/fixture.ts';

describe('config', () => {
  it('finds the project root from a nested folder, and null outside a project', () => {
    const root = diskProject();
    expect(findProjectRoot(join(root, 'content', 'en', 'spells'))).toBe(root);
    expect(findProjectRoot(join(root, '..'))).toBeNull();
  });

  it('reads content root, vocabulary pointer and settings over defaults', () => {
    const config = loadConfig(diskProject());
    expect(config.contentRoot.replaceAll('\\', '/')).toMatch(/\/content$/);
    expect([...config.vocabulary.damageTypes]).toEqual(['fire', 'piercing', 'holy']);
    expect(config.settings.aliases).toEqual({ banished: 'condition:banishment' });
    expect(config.settings.lowercaseNamespaces).toEqual(DEFAULT_SETTINGS.lowercaseNamespaces);
  });

  it('yields an empty vocabulary when the pointer or file is missing', () => {
    const root = diskProject();
    writeFileSync(join(root, 'content-lint.config.json'), JSON.stringify({ contentRoot: 'content', vocabulary: { damageTypes: { file: 'vocabulary.json', pointer: 'game.nope' } } }));
    expect(loadConfig(root).vocabulary.damageTypes.size).toBe(0);
  });
});
