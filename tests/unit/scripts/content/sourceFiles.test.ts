/**
 * @fileoverview Tests that the source file list follows git and `.pawignore`.
 *
 * @module tests/unit/scripts/content/sourceFiles.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { listSourceFiles } from '../../../../.github/scripts/sourceFiles';

/**
 * Time limit for tests that start other processes, which are slow on a busy machine.
 */
const PROCESS_TIMEOUT_MS = 30_000;

vi.setConfig({
  testTimeout: PROCESS_TIMEOUT_MS,
  hookTimeout: PROCESS_TIMEOUT_MS,
});

let rootDir: string;

/**
 * Writes an empty file below the temporary root.
 *
 * @param {string} file - Root-relative path
 * @param {string} [text] - Content
 * @returns {void}
 */
function write(file: string, text = ''): void {
  const full = path.join(rootDir, file);
  mkdirSync(path.dirname(full), { recursive: true });
  writeFileSync(full, text);
}

beforeEach(() => {
  rootDir = mkdtempSync(path.join(tmpdir(), 'source-files-'));
  execFileSync('git', ['init', '-q'], { cwd: rootDir });
});

afterEach(() => rmSync(rootDir, { recursive: true, force: true }));

describe('listSourceFiles', () => {
  it('lists tracked and untracked files with the given extensions', () => {
    write('src/a.ts');
    execFileSync('git', ['add', '-f', 'src/a.ts'], { cwd: rootDir });
    write('src/b.ts');
    write('src/c.scss');
    expect(listSourceFiles(rootDir, ['.ts'])).toEqual(['src/a.ts', 'src/b.ts']);
  });

  it('leaves out what git, .pawignore or PAW itself ignores', () => {
    write('.gitignore', 'built\n');
    write('.pawignore', '# notes\ntests\nscripts/db/*\n');
    write('src/a.ts');
    write('built/a.ts');
    write('tests/unit/a.ts');
    write('scripts/db/a.ts');
    write('scripts/a.ts');
    write('.paw/gates/a.ts');
    write('node_modules/x/a.ts');
    const expected = ['scripts/a.ts', 'src/a.ts'];
    expect(listSourceFiles(rootDir, ['.ts'])).toEqual(expected);
    execFileSync('git', ['add', 'src', 'tests', 'scripts', '.paw'], {
      cwd: rootDir,
    });
    expect(listSourceFiles(rootDir, ['.ts'])).toEqual(expected);
  });

  it('leaves out a tracked file that is gone from the disk', () => {
    write('src/a.ts');
    execFileSync('git', ['add', 'src/a.ts'], { cwd: rootDir });
    rmSync(path.join(rootDir, 'src/a.ts'));
    expect(listSourceFiles(rootDir, ['.ts'])).toEqual([]);
  });
});
