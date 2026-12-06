#!/usr/bin/env -S npx tsx
/**
 * @fileoverview Command line entry that lints the content tree and exits
 * non-zero on any error.
 * @module main/cli
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { atLeast, formatFile, formatSummary, type FileReport } from '../adapters/cliReport.ts';
import { findProjectRoot, loadConfig } from '../adapters/config.ts';
import { openWorkspace, type Workspace } from '../adapters/workspace.ts';
import { applyFixes } from '../application/applyFixes.ts';
import { SEVERITY_ORDER, type Severity } from '../domain/diagnostic.ts';

/**
 * Options read from the command line.
 *
 * @interface CliOptions
 * @property {string} project - Folder the configuration search starts in
 * @property {Severity} level - Quietest severity printed and fixed
 * @property {boolean} fix - Whether fixes are written to disk
 * @property {boolean} quiet - Whether only the summary is printed
 * @property {readonly string[]} rules - Rule ids to keep, all when empty
 * @property {readonly string[]} paths - Files or folders to report on, all when empty
 */
interface CliOptions {
  project: string;
  level: Severity;
  fix: boolean;
  quiet: boolean;
  rules: readonly string[];
  paths: readonly string[];
}

/**
 * Reads the command line.
 *
 * @param {readonly string[]} argv - Arguments after the script name
 * @returns {CliOptions} Parsed options
 */
export function parseArguments(argv: readonly string[]): CliOptions {
  const options = { project: process.cwd(), level: 'warning' as Severity, fix: false, quiet: false, rules: [] as string[], paths: [] as string[] };
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index] ?? '';
    const value = argv[index + 1] ?? '';
    if (argument === '--fix') options.fix = true;
    else if (argument === '--quiet') options.quiet = true;
    else if (argument === '--project') options.project = argv[(index += 1)] ?? options.project;
    else if (argument === '--rule') options.rules.push(argv[(index += 1)] ?? '');
    else if (argument === '--level' && (SEVERITY_ORDER as readonly string[]).includes(value)) options.level = argv[(index += 1)] as Severity;
    else if (!argument.startsWith('--')) options.paths.push(argument);
  }
  return options;
}

/**
 * Collects the findings the options ask for.
 *
 * @param {Workspace} workspace - Scanned content tree
 * @param {CliOptions} options - Parsed options
 * @returns {FileReport[]} Findings per file, files without findings left out
 */
function collect(workspace: Workspace, options: CliOptions): FileReport[] {
  const wanted = options.paths.map((path) => resolve(path).replaceAll('\\', '/').toLowerCase());
  const reports: FileReport[] = [];
  for (const document of workspace.documents()) {
    const absolute = workspace.toAbsolutePath(document.path).replaceAll('\\', '/');
    if (wanted.length > 0 && !wanted.some((path) => absolute.toLowerCase() === path || absolute.toLowerCase().startsWith(`${path}/`))) continue;
    const diagnostics = workspace
      .lint(document.path)
      .filter((diagnostic) => atLeast(diagnostic.severity, options.level) && (options.rules.length === 0 || options.rules.includes(diagnostic.ruleId)));
    if (diagnostics.length > 0) reports.push({ path: absolute, text: document.text, diagnostics });
  }
  return reports;
}

/**
 * Runs the command line.
 *
 * @param {readonly string[]} argv - Arguments after the script name
 * @returns {number} Process exit code, 1 when any error remains
 */
export function run(argv: readonly string[]): number {
  const options = parseArguments(argv);
  const projectRoot = findProjectRoot(options.project);
  if (projectRoot === null) {
    console.error(`No content-lint.config.json found at or above ${options.project}.`);
    return 2;
  }
  const workspace = openWorkspace(loadConfig(projectRoot));
  let reports = collect(workspace, options);
  if (options.fix) {
    let fixed = 0;
    for (const report of reports) {
      const result = applyFixes(readFileSync(report.path, 'utf8'), report.diagnostics);
      if (result.applied === 0) continue;
      writeFileSync(report.path, result.text);
      workspace.update(workspace.toContentPath(report.path) ?? '', result.text);
      fixed += result.applied;
    }
    process.stdout.write(`Applied ${fixed} fixes.\n`);
    reports = collect(workspace, options);
  }
  if (!options.quiet) for (const report of reports) process.stdout.write(`${formatFile(report).join('\n')}\n`);
  process.stdout.write(`${formatSummary(reports).join('\n')}\n`);
  return reports.some((report) => report.diagnostics.some((diagnostic) => diagnostic.severity === 'error')) ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename)) process.exitCode = run(process.argv.slice(2));
