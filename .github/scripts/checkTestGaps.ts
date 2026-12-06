/**
 * Test Gaps Check
 *
 * @fileoverview Verifies that changed source files (compared to git HEAD) have
 * corresponding test files.
 *
 * @module .github/scripts/check-test-gaps
 * @version 2.0.0
 * @author Typeir
 * @since 3.0.0
 */

import { execSync } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getMatchingFiles } from '@/lib/utils/getMatchingFiles';
import type {
  CheckFailure,
  CheckOptions,
  CheckResult,
} from './health-check-types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '../..');

const EXCLUDED_PATTERNS = [
  /\.d\.ts$/,
  /types\.ts$/,
  /\.config\.(ts|js)$/,
  /[/\\]index\.(ts|tsx)$/,
  /\.module\.(scss|css)$/,
  /\.stories\.(ts|tsx)$/,
  /\.test\.(ts|tsx)$/,
];

/**
 * Run a git command and return stdout, or empty string on failure.
 *
 * @param {string} command - Git command to run
 * @returns Trimmed stdout
 */
function safeGitOutput(command: string): string {
  try {
    return execSync(command, { cwd: ROOT, encoding: 'utf-8' }).trim();
  } catch {
    return '';
  }
}

/**
 * Retrieve changed TypeScript source files from git.
 *
 * @returns Relative paths of changed files under src/
 */
function getChangedFiles(): string[] {
  const unstaged = safeGitOutput('git diff --name-only HEAD -- src/');
  const staged = safeGitOutput('git diff --cached --name-only -- src/');
  const untracked = safeGitOutput(
    'git ls-files --others --exclude-standard -- src/',
  );

  const combined = new Set([
    ...unstaged.split('\n').filter(Boolean),
    ...staged.split('\n').filter(Boolean),
    ...untracked.split('\n').filter(Boolean),
  ]);
  return [...combined].filter((f) => /\.(ts|tsx)$/.test(f));
}

/**
 * Recursively find all TypeScript source files under a directory.
 *
 * @param {string} dir Directory to scan
 * @param {string} rootDir Root for relative path calculation
 * @returns Relative file paths
 */
async function findAllSourceFiles(
  dir: string,
  rootDir?: string,
): Promise<string[]> {
  const root = rootDir ?? ROOT;
  const files = await getMatchingFiles(dir, /\.(ts|tsx)$/, true);
  return files.map((full) => path.relative(root, full));
}

/**
 * Build a lazy index mapping lowercase source-file basenames to the absolute
 * paths of every test file that imports them.
 *
 * @param {string} rootDir Project root directory
 * @returns Map from lowercase basename (no extension) to matching test paths
 */
async function buildImportIndex(
  rootDir: string,
): Promise<Map<string, string[]>> {
  const testRoots = [
    path.join(rootDir, 'tests', 'unit'),
    path.join(rootDir, 'tests', 'integration'),
  ];
  const index = new Map<string, string[]>();

  for (const root of testRoots) {
    const files = await getMatchingFiles(root, /\.test\.(ts|tsx)$/, true);
    for (const full of files) {
      const content = await fs.readFile(full, 'utf-8').catch(() => '');
      const importedNames = [...content.matchAll(/from\s+['"][^'"]+['"]/g)]
        .map((m) => m[0].replace(/from\s+['"]/, '').replace(/['"]$/, ''))
        .map((p) =>
          path
            .basename(p)
            .replace(/\.(ts|tsx)$/, '')
            .toLowerCase(),
        );
      for (const name of importedNames) {
        const list = index.get(name) ?? [];
        list.push(full);
        index.set(name, list);
      }
    }
  }
  return index;
}

/** Cached import index, populated on first use. */
let importIndexCache: Map<string, string[]> | null = null;

/**
 * Check whether a corresponding test file exists for a source file.
 *
 * @param {string} sourcePath Relative source file path
 * @param {string} rootDir Project root directory
 * @returns True when at least one matching test file exists
 */
async function hasTestFile(
  sourcePath: string,
  rootDir: string,
): Promise<boolean> {
  const baseName = sourcePath.replace(/\.(ts|tsx)$/, '');
  /* Both extensions, either way round: a `.ts` module that has to be rendered
     to be tested needs JSX in its test, and a `.tsx` component may be covered
     by one that renders nothing. */
  const candidates = ['unit', 'integration'].flatMap((kind) =>
    ['.ts', '.tsx'].map((ext) =>
      path.join(rootDir, 'tests', kind, `${baseName}.test${ext}`),
    ),
  );
  for (const candidate of candidates) {
    try {
      await fs.access(candidate);
      return true;
    } catch {
      continue;
    }
  }

  if (!importIndexCache) {
    importIndexCache = await buildImportIndex(rootDir);
  }
  const sourceBasename = path
    .basename(sourcePath)
    .replace(/\.(ts|tsx)$/, '')
    .toLowerCase();
  return (importIndexCache.get(sourceBasename) ?? []).length > 0;
}

/**
 * Execute the test-gaps check and return a structured result.
 *
 * @param {CheckOptions} [options] - Optional execution context from PAW gates
 * @returns Check result with any violations
 */
export async function runCheck(options?: CheckOptions): Promise<CheckResult> {
  const rootDir = options?.rootDir ?? ROOT;
  importIndexCache = null;

  let filesToCheck: string[];
  if (options?.files) {
    filesToCheck = options.files;
  } else {
    filesToCheck = getChangedFiles();
    if (filesToCheck.length === 0) {
      filesToCheck = await findAllSourceFiles(
        path.join(rootDir, 'src'),
        rootDir,
      );
    }
  }

  filesToCheck = filesToCheck.filter(
    (f) =>
      (f.startsWith('src/') || f.startsWith('src\\')) &&
      !EXCLUDED_PATTERNS.some((pattern) => pattern.test(f)),
  );

  const failures: CheckFailure[] = [];
  for (const file of filesToCheck) {
    const absPath = path.join(rootDir, file);
    try {
      await fs.access(absPath);
    } catch {
      continue;
    }
    const hasTest = await hasTestFile(file, rootDir);
    if (!hasTest) {
      const normalizedPath = file.replace(/\\/g, '/');
      const ext = path.extname(normalizedPath);
      const base = normalizedPath.replace(/\.(ts|tsx)$/, '');
      failures.push({
        file: normalizedPath,
        rule: 'missing-test',
        message: `No test file found for ${normalizedPath}`,
        suggestion: `Create tests/unit/${base}.test${ext}`,
        severity: 'critical',
        indirectFix: true,
      });
    }
  }

  return {
    check: 'test-gaps',
    severity: failures.length > 0 ? 'critical' : 'info',
    passed: failures.length === 0,
    failures,
    stats: {
      total_files_checked: filesToCheck.length,
      violations_found: failures.length,
    },
  };
}

/**
 * Standalone entry point.
 */
async function main(): Promise<void> {
  const result = await runCheck();
  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  process.exit(result.passed ? 0 : 1);
}

if (
  path.normalize(process.argv[1] ?? '') ===
  path.normalize(fileURLToPath(import.meta.url))
) {
  main().catch((err: Error) => {
    console.error('\u274c Fatal:', err.message);
    process.exit(1);
  });
}
