/**
 * Test Runner — Parallel Project Orchestrator
 *
 * @fileoverview Runs vitest projects with bounded parallelism.
 *
 * @module runTests
 * @author Typeir
 * @version 1.1.0
 * @since 2026-02-10
 */

import { spawn } from 'child_process';
import { existsSync, readFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const CI_PROJECT_CONCURRENCY = 2;
const LOCAL_PROJECT_CONCURRENCY = 3;

/** Data file that declares every vitest project; `vitest.config.ts` and the CI matrix read it too. */
const PROJECTS_FILE = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../projects.json',
);

/**
 * One project as the runner reads it from the data file.
 *
 * @typedef {object} DeclaredProject
 * @property {string} name - Project name
 * @property {boolean} [exclusive] - Run alone, after every other project has finished
 */
type DeclaredProject = { name: string; exclusive?: boolean };

const DECLARED = JSON.parse(
  readFileSync(PROJECTS_FILE, 'utf8'),
) as DeclaredProject[];

/**
 * Project names in the order they are declared, largest first.
 */
export const PROJECTS: string[] = DECLARED.map((project) => project.name);

/**
 * Projects whose tests are sensitive to machine load, so nothing else runs beside them.
 */
export const EXCLUSIVE_PROJECTS: string[] = DECLARED.filter(
  (project) => project.exclusive,
).map((project) => project.name);

/**
 * Splits projects into the ones that share the machine and the ones that run alone.
 *
 * @param {string[]} projects - Every project name
 * @param {string[]} exclusive - Names that must run alone
 * @returns {{ shared: string[]; alone: string[] }} Both groups, each in its original order
 */
export function partitionProjects(
  projects: string[],
  exclusive: string[],
): { shared: string[]; alone: string[] } {
  return {
    shared: projects.filter((project) => !exclusive.includes(project)),
    alone: projects.filter((project) => exclusive.includes(project)),
  };
}

type ProjectResult = { project: string; exitCode: number };

/** Flags the runner consumes itself; `true` means the flag takes a separate value. */
const RUNNER_FLAGS: Record<string, boolean> = {
  '--sequential': false,
  '--concurrency': true,
};

/**
 * Arguments split by who they are for.
 *
 * @typedef {object} SplitArgs
 * @property {string[]} paths - Test files or folders, run in one vitest process
 * @property {string[]} forwarded - Everything else, passed to vitest unchanged
 */
export type SplitArgs = { paths: string[]; forwarded: string[] };

/**
 * Tells whether an argument names a test file or folder.
 *
 * @param {string} arg - Command line argument
 * @param {(candidate: string) => boolean} exists - Reports whether a path exists on disk
 * @returns {boolean} True for an existing path or anything shaped like a test file
 */
function isTestPath(arg: string, exists: (candidate: string) => boolean): boolean {
  if (arg.startsWith('-')) return false;
  return /\.test\.(ts|tsx)$/.test(arg) || exists(arg);
}

/**
 * Separates test paths from the arguments meant for vitest, dropping the runner's own flags.
 *
 * @param {string[]} args - Command line arguments
 * @param {(candidate: string) => boolean} [exists=existsSync] - Reports whether a path exists on disk
 * @returns {SplitArgs} Paths and forwarded arguments, each in its original order
 */
export function splitArgs(
  args: string[],
  exists: (candidate: string) => boolean = existsSync,
): SplitArgs {
  const paths: string[] = [];
  const forwarded: string[] = [];

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    const flag = arg.split('=')[0];

    if (flag in RUNNER_FLAGS) {
      if (RUNNER_FLAGS[flag] && !arg.includes('=')) i += 1;
      continue;
    }

    if (isTestPath(arg, exists)) paths.push(arg);
    else forwarded.push(arg);
  }

  return { paths, forwarded };
}

/**
 * Quotes an argument for the shell when it holds whitespace or a quote.
 *
 * @param {string} arg - Raw argument
 * @returns {string} The argument, double-quoted when needed
 */
export function quoteArg(arg: string): string {
  return /[\s"]/.test(arg) ? `"${arg.replace(/"/g, '\\"')}"` : arg;
}

/**
 * Parse positive integer input.
 *
 * @param {string | undefined} value - Raw input value
 * @returns {number | undefined} Parsed positive integer, otherwise undefined
 */
function parsePositiveInteger(value: string | undefined): number | undefined {
  const parsed = Number.parseInt(value ?? '', 10);
  if (Number.isNaN(parsed) || parsed <= 0) {
    return undefined;
  }

  return parsed;
}

/**
 * Parse concurrency from command line and environment.
 *
 * @param {string[]} args - Command line arguments
 * @returns {number} Positive concurrency value
 */
function resolveConcurrency(args: string[]): number {
  const defaultConcurrency = process.env.CI
    ? CI_PROJECT_CONCURRENCY
    : LOCAL_PROJECT_CONCURRENCY;

  const envConcurrency = parsePositiveInteger(process.env.TEST_CONCURRENCY);

  let cliConcurrency: number | undefined;
  let useSequential = false;

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];

    /* Skip non-flag arguments (test paths) */
    if (!arg.startsWith('--')) {
      continue;
    }

    if (arg === '--sequential') {
      useSequential = true;
      continue;
    }

    if (arg.startsWith('--concurrency=')) {
      cliConcurrency = parsePositiveInteger(arg.split('=')[1]);
      continue;
    }

    if (arg === '--concurrency') {
      cliConcurrency = parsePositiveInteger(args[i + 1]);
      i += 1;
    }
  }

  if (useSequential) {
    return 1;
  }

  if (cliConcurrency !== undefined) {
    return cliConcurrency;
  }

  if (envConcurrency !== undefined) {
    return envConcurrency;
  }

  return defaultConcurrency;
}

/**
 * Known stderr noise patterns to suppress.
 *
 * @param {string} output - Raw stderr string
 * @returns {boolean} True if output should be suppressed
 */
function isSuppressedStderr(output: string): boolean {
  return (
    output.includes('CJS build of Vite') ||
    output.includes('vite-cjs-node-api-deprecated')
  );
}

/**
 * Run one vitest process and return its exit code.
 *
 * @param {string} label - Name printed for this run
 * @param {string[]} vitestArgs - Arguments after `vitest run`
 * @returns {Promise<number>} Promise resolving to exit code
 */
function runVitest(label: string, vitestArgs: string[]): Promise<number> {
  return new Promise((resolve) => {
    process.stdout.write(`\n${'─'.repeat(50)}\n`);
    process.stdout.write(`▶ Running: ${label}\n`);
    process.stdout.write('─'.repeat(50) + '\n');

    const child = spawn('vitest', ['run', ...vitestArgs.map(quoteArg)], {
      stdio: ['inherit', 'inherit', 'pipe'],
      shell: true,
    });

    child.stderr.on('data', (data: Buffer) => {
      const output = data.toString();
      if (!isSuppressedStderr(output)) {
        process.stderr.write(data);
      }
    });

    child.on('close', (code: number | null) => {
      const exitCode = code ?? 1;
      if (exitCode === 0) {
        process.stdout.write(`✅ ${label} — passed\n`);
      } else {
        process.stdout.write(`❌ ${label} — failed (exit ${exitCode})\n`);
      }
      resolve(exitCode);
    });
  });
}

/**
 * Run projects with bounded parallelism.
 *
 * @param {string[]} projects - Project names to execute
 * @param {number} concurrency - Maximum number of concurrent project processes
 * @param {string[]} forwarded - Arguments passed to every vitest process
 * @returns {Promise<ProjectResult[]>} Project results in input order
 */
async function runProjects(
  projects: string[],
  concurrency: number,
  forwarded: string[],
): Promise<ProjectResult[]> {
  const resultMap = new Map<string, number>();
  let index = 0;

  async function worker(): Promise<void> {
    while (true) {
      const currentIndex = index;
      index += 1;

      if (currentIndex >= projects.length) {
        return;
      }

      const project = projects[currentIndex];
      const exitCode = await runVitest(project, [
        '--project',
        project,
        ...forwarded,
      ]);
      resultMap.set(project, exitCode);
    }
  }

  const workerCount = Math.min(concurrency, projects.length);
  const workers = Array.from({ length: workerCount }, () => worker());
  await Promise.all(workers);

  return projects.map((project) => ({
    project,
    exitCode: resultMap.get(project) ?? 1,
  }));
}

/**
 * Main orchestrator.
 *
 * @returns {Promise<void>} Process completion signal
 */
async function main(): Promise<void> {
  const cliArgs = process.argv.slice(2);
  const concurrency = resolveConcurrency(cliArgs);

  const { paths, forwarded } = splitArgs(cliArgs);

  if (paths.length > 0) {
    process.stdout.write(`🧪 Running ${paths.length} test path(s) in one process...\n`);
    process.exit(await runVitest(paths.join(' '), [...paths, ...forwarded]));
  }

  const projects = PROJECTS;
  const extra = forwarded.length > 0 ? ` and ${forwarded.join(' ')}` : '';
  process.stdout.write(
    `🧪 Running ${projects.length} test projects with concurrency ${concurrency}${extra}...\n`,
  );

  const { shared, alone } = partitionProjects(projects, EXCLUSIVE_PROJECTS);
  const results = [
    ...(await runProjects(shared, concurrency, forwarded)),
    ...(await runProjects(alone, 1, forwarded)),
  ];

  process.stdout.write(`\n${'═'.repeat(50)}\n`);
  process.stdout.write('📊 Test Results Summary\n');
  process.stdout.write('═'.repeat(50) + '\n');

  const failed = results.filter((r) => r.exitCode !== 0);
  const passed = results.filter((r) => r.exitCode === 0);

  for (const r of results) {
    const icon = r.exitCode === 0 ? '✅' : '❌';
    process.stdout.write(`  ${icon} ${r.project}\n`);
  }

  process.stdout.write(`\n  Passed: ${passed.length}/${projects.length}\n`);

  if (failed.length > 0) {
    process.stdout.write(`  Failed: ${failed.map((f) => f.project).join(', ')}\n`);
    process.exit(1);
  }

  process.exit(0);
}

/**
 * Runs only when invoked directly.
 */
const invokedDirectly = process.argv[1]?.replace(/\\/g, '/').endsWith('runTests.ts');

if (invokedDirectly) {
  main().catch((error: unknown) => {
    console.error('❌ Fatal error in test runner:', error);
    process.exit(1);
  });
}
