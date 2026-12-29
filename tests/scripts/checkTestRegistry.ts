/**
 * Test Registry Check
 *
 * @fileoverview Fails when a test file is in no vitest project, in two or in
 * one the runner skips.
 *
 * @module checkTestRegistry
 * @author Typeir
 * @version 1.0.0
 * @since 9.0.0
 */

import { spawnSync } from 'child_process';
import { readdirSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { PROJECTS } from './runTests';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

/** Folders whose test files vitest runs. */
const TEST_ROOTS = ['tests/unit', 'tests/integration'];

/** File name shape of a vitest test. */
const TEST_FILE = /\.test\.(ts|tsx)$/;

/**
 * One file as vitest lists it.
 *
 * @typedef {object} ListedFile
 * @property {string} file - Absolute path of the test file
 * @property {string} projectName - Vitest project that runs it
 */
type ListedFile = { file: string; projectName: string };

/**
 * What the comparison found.
 *
 * @typedef {object} RegistryReport
 * @property {string[]} orphans - Test files on disk that no project runs
 * @property {string[]} duplicates - Test files that more than one project runs
 * @property {string[]} unrunProjects - Projects with files that the runner list omits
 * @property {string[]} emptyProjects - Runner list entries that match no file
 */
export type RegistryReport = {
  orphans: string[];
  duplicates: string[];
  unrunProjects: string[];
  emptyProjects: string[];
};

/**
 * Turns a path into a forward-slash path relative to the repository root.
 *
 * @param {string} file - Absolute or relative path
 * @returns {string} Root-relative path with forward slashes
 */
function relative(file: string): string {
  return path.relative(ROOT, path.resolve(ROOT, file.replace(/\\/g, '/'))).split(path.sep).join('/');
}

/**
 * Lists every test file under a folder.
 *
 * @param {string} dir - Folder relative to the repository root
 * @returns {string[]} Root-relative test file paths
 */
function findTestFiles(dir: string): string[] {
  return readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap(
    (entry) => {
      const child = `${dir}/${entry.name}`;
      if (entry.isDirectory()) return findTestFiles(child);
      return TEST_FILE.test(entry.name) ? [child] : [];
    },
  );
}

/**
 * Asks vitest which files each project would run.
 *
 * @returns {ListedFile[]} Every file with its project
 * @throws {Error} When vitest does not return a JSON list
 */
function listVitestFiles(): ListedFile[] {
  const result = spawnSync('npx vitest list --filesOnly --json', {
    cwd: ROOT,
    shell: true,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  const start = result.stdout.indexOf('[');
  if (result.status !== 0 || start === -1) {
    throw new Error(`vitest list failed (exit ${result.status}): ${result.stderr}`);
  }
  return JSON.parse(result.stdout.slice(start)) as ListedFile[];
}

/**
 * Compares the files on disk, the files vitest lists and the runner's project list.
 *
 * @param {string[]} onDisk - Root-relative test files found on disk
 * @param {ListedFile[]} listed - Files as vitest lists them
 * @param {string[]} runnerProjects - Project names the runner executes
 * @returns {RegistryReport} Everything that does not line up
 */
export function compareRegistry(
  onDisk: string[],
  listed: ListedFile[],
  runnerProjects: string[],
): RegistryReport {
  const projectsByFile = new Map<string, Set<string>>();
  for (const entry of listed) {
    const file = relative(entry.file);
    const projects = projectsByFile.get(file) ?? new Set<string>();
    projects.add(entry.projectName);
    projectsByFile.set(file, projects);
  }

  const listedProjects = new Set(listed.map((entry) => entry.projectName));

  return {
    orphans: onDisk.filter((file) => !projectsByFile.has(file)).sort(),
    duplicates: [...projectsByFile]
      .filter(([, projects]) => projects.size > 1)
      .map(([file, projects]) => `${file} (${[...projects].sort().join(', ')})`)
      .sort(),
    unrunProjects: [...listedProjects]
      .filter((project) => !runnerProjects.includes(project))
      .sort(),
    emptyProjects: runnerProjects
      .filter((project) => !listedProjects.has(project))
      .sort(),
  };
}

/**
 * Prints one section of the report.
 *
 * @param {string} title - What the entries have in common
 * @param {string[]} entries - Offending files or projects
 * @returns {void}
 */
function printSection(title: string, entries: string[]): void {
  if (entries.length === 0) return;
  console.error(`\n❌ ${title}:`);
  for (const entry of entries) console.error(`   ${entry}`);
}

/**
 * Runs the check and exits non-zero on any mismatch.
 *
 * @returns {void}
 */
function main(): void {
  const onDisk = TEST_ROOTS.flatMap(findTestFiles);
  const listed = listVitestFiles();
  const report = compareRegistry(onDisk, listed, PROJECTS);

  printSection('Test files that no vitest project runs', report.orphans);
  printSection('Test files that more than one project runs', report.duplicates);
  printSection(
    'Projects in vitest.config.ts missing from PROJECTS in tests/scripts/runTests.ts',
    report.unrunProjects,
  );
  printSection('PROJECTS entries that match no test file', report.emptyProjects);

  const problems =
    report.orphans.length +
    report.duplicates.length +
    report.unrunProjects.length +
    report.emptyProjects.length;

  if (problems > 0) {
    console.error(
      '\nAdd the folder to a project include list in vitest.config.ts, or the project to PROJECTS.',
    );
    process.exit(1);
  }

  console.log(
    `✅ ${onDisk.length} test files, each in exactly one of ${PROJECTS.length} projects the runner executes.`,
  );
}

const invokedDirectly = process.argv[1]
  ?.replace(/\\/g, '/')
  .endsWith('checkTestRegistry.ts');

if (invokedDirectly) main();
