/**
 * @fileoverview Tests for the skill copies.
 *
 * @module tests/unit/scripts/bootstrap/syncSkills.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  MANIFEST,
  syncSkills,
} from '../../../../scripts/bootstrap/syncSkills';

let root: string;

/**
 * Writes a file into the scratch repository.
 *
 * @param {string} file - Repository-relative path.
 * @param {string} text - File content.
 */
function put(file: string, text: string): void {
  mkdirSync(dirname(join(root, file)), { recursive: true });
  writeFileSync(join(root, file), text);
}

/**
 * Reads a file of the scratch repository.
 *
 * @param {string} file - Repository-relative path.
 * @returns {string | null} Content, or null when the file is missing.
 */
function read(file: string): string | null {
  return existsSync(join(root, file))
    ? readFileSync(join(root, file), 'utf8')
    : null;
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'ik-skills-'));
  put('.github/skills/one/SKILL.md', 'one');
  put('.github/skills/one/references/a.md', 'a');
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

describe('syncSkills', () => {
  it('copies every file and repeats without change', () => {
    expect(syncSkills(root)).toBeNull();
    expect(syncSkills(root)).toBeNull();
    expect(read('.claude/skills/one/SKILL.md')).toBe('one');
    expect(read('.claude/skills/one/references/a.md')).toBe('a');
  });

  it('follows edits and deletions in the source', () => {
    syncSkills(root);
    put('.github/skills/one/SKILL.md', 'new');
    rmSync(join(root, '.github/skills/one/references'), { recursive: true });
    expect(syncSkills(root)).toBeNull();
    expect(read('.claude/skills/one/SKILL.md')).toBe('new');
    expect(existsSync(join(root, '.claude/skills/one/references'))).toBe(false);
  });

  it('removes the copy of a deleted skill', () => {
    syncSkills(root);
    rmSync(join(root, '.github/skills/one'), { recursive: true });
    expect(syncSkills(root)).toBeNull();
    expect(existsSync(join(root, '.claude/skills/one'))).toBe(false);
  });

  it('keeps an edited copy, also when its skill is gone', () => {
    syncSkills(root);
    put('.claude/skills/one/SKILL.md', 'edited');
    put('.github/skills/one/SKILL.md', 'new');
    expect(syncSkills(root)).toContain('has edits in SKILL.md');
    rmSync(join(root, '.github/skills/one'), { recursive: true });
    expect(syncSkills(root)).toContain('has edits in SKILL.md');
    expect(read('.claude/skills/one/SKILL.md')).toBe('edited');
  });

  it('keeps folders it did not create', () => {
    put('.claude/skills/one/SKILL.md', 'mine');
    put('.claude/skills/other/SKILL.md', 'other');
    expect(syncSkills(root)).toContain('was not created by this script');
    expect(read('.claude/skills/one/SKILL.md')).toBe('mine');
    expect(read('.claude/skills/other/SKILL.md')).toBe('other');
  });

  it('refills a folder whose files a checkout removed', () => {
    syncSkills(root);
    rmSync(join(root, '.claude/skills/one/SKILL.md'));
    expect(syncSkills(root)).toBeNull();
    expect(read('.claude/skills/one/SKILL.md')).toBe('one');
  });

  it('writes nothing through links', () => {
    put('.claude/settings.json', '{}');
    symlinkSync(
      join(root, '.github/skills'),
      join(root, '.claude/skills'),
      'junction',
    );
    expect(syncSkills(root)).toContain('is a link');
    expect(read(`.github/skills/one/${MANIFEST}`)).toBeNull();
    rmSync(join(root, '.claude/skills'));
    mkdirSync(join(root, '.claude/skills'));
    symlinkSync(
      join(root, '.github/skills/one'),
      join(root, '.claude/skills/one'),
      'junction',
    );
    expect(syncSkills(root)).toContain('is a link');
    expect(read(`.github/skills/one/${MANIFEST}`)).toBeNull();
  });

  it('returns a failure instead of throwing', () => {
    put('.claude', 'a file where the folder belongs');
    expect(syncSkills(root)).toContain('Skills not copied');
  });
});
