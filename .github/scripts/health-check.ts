/**
 * @fileoverview Aggregates health checks with optional --changed-only filtering.
 *
 * @module .github/scripts/health-check
 * @author Typeir
 * @version 1.0.0
 * @since 2.0.0
 */

import { execSync } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runCheck as checkAnchors } from './checkAnchors';
import { runCheck as checkAntipatterns } from './checkAntipatterns';
import { runCheck as checkAspects } from './checkAspects';
import { runCheck as checkDuplicateCssAttributes } from './checkDuplicateCssAttributes';
import { runCheck as checkDuplicateCssSelectors } from './checkDuplicateCssSelectors';
import { runCheck as checkFileLength } from './checkFileLength';
import { runCheck as checkJsdocQuality } from './checkJsdocQuality';
import { runCheck as checkMdxFormat } from './checkMdxFormat';
import { runCheck as checkOrmDecorators } from './checkOrmDecorators';
import { runCheck as checkOrphanedMdxLinks } from './checkOrphanedMdxLinks';
import { runCheck as checkSmokeTests } from './checkSmokeTests';
import { runCheck as checkSourceComments } from './checkSourceComments';
import { runCheck as checkStylesheetColors } from './checkStylesheetColors';
import { runCheck as checkTestGaps } from './checkTestGaps';
import { runCheck as checkTsCompilation } from './checkTsCompilation';
import type { CheckResult, HealthReport } from './health-check-types';
import {
  isIgnored,
  parseIgnoreDirectives,
  type IgnoreDirective,
} from './ignoreDirectives';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '../..');
const CONTENT_SUBMODULE = path.join(ROOT, 'src', 'content');
const changedOnlyMode = process.argv.includes('--changed-only');
/**
 * Entry for a single check step in the composite run.
 */
interface CheckEntry {
  /** Display name, and the gate id that `paw:gate:` directives use */
  name: string;
  /** Gate id where it differs from the name */
  gate?: string;
  /** Function that runs the check */
  run: () => Promise<CheckResult>;
}

const CHECKS: CheckEntry[] = [
  { name: 'file-length', run: checkFileLength },
  { name: 'duplicate-css-selectors', run: checkDuplicateCssSelectors },
  { name: 'duplicate-css-attributes', run: checkDuplicateCssAttributes },
  { name: 'stylesheet-colors', run: checkStylesheetColors },
  { name: 'jsdoc-quality', run: checkJsdocQuality },
  { name: 'source-comments', run: checkSourceComments },
  { name: 'antipatterns', run: checkAntipatterns },
  { name: 'orm-decorators', run: checkOrmDecorators },
  { name: 'test-gaps', run: checkTestGaps },
  { name: 'mdx-format', gate: 'content-format', run: checkMdxFormat },
  { name: 'orphaned-mdx-links', run: checkOrphanedMdxLinks },
  { name: 'smoke-tests', run: checkSmokeTests },
  { name: 'type-script-check', gate: 'type-script', run: checkTsCompilation },
  { name: 'anchors', run: checkAnchors },
  { name: 'aspects', run: checkAspects },
];

/**
 * Highest severity among failures.
 *
 * @param {CheckResult['failures']} failures - Filtered failures
 * @returns {CheckResult['severity']} Aggregate check severity
 */
function getSeverityForFailures(
  failures: CheckResult['failures'],
): CheckResult['severity'] {
  const levels = new Set(failures.map((failure) => failure.severity));
  if (levels.has('critical')) return 'critical';
  return levels.has('warning') ? 'warning' : 'info';
}

/**
 * Build a new check result after failure filtering.
 *
 * @remarks An info finding is a measurement, so it is reported and never fails a check.
 *
 * @param result Original check result
 * @param failures Filtered failures
 * @param totalBeforeFilter Failure count before filtering
 * @param beforeKey Stats key for the pre-filter count
 * @returns Updated check result
 */
function buildFilteredResult(
  result: CheckResult,
  failures: CheckResult['failures'],
  totalBeforeFilter: number,
  beforeKey: string,
): CheckResult {
  const severity = getSeverityForFailures(failures);
  const actionable = failures.filter((failure) => failure.severity !== 'info');
  const criticalCount = failures.filter(
    (failure) => failure.severity === 'critical',
  ).length;
  const nextStats = {
    ...result.stats,
    violations_found: failures.length,
    [beforeKey]: totalBeforeFilter,
  };
  if (
    Object.prototype.hasOwnProperty.call(result.stats, 'critical_violations') ||
    Object.prototype.hasOwnProperty.call(result.stats, 'warning_violations')
  ) {
    nextStats.critical_violations = criticalCount;
    nextStats.warning_violations = actionable.length - criticalCount;
  }
  if (
    Object.prototype.hasOwnProperty.call(result.stats, 'critical') ||
    Object.prototype.hasOwnProperty.call(result.stats, 'warnings')
  ) {
    nextStats.critical = criticalCount;
    nextStats.warnings = actionable.length - criticalCount;
  }

  return {
    ...result,
    passed: actionable.length === 0,
    severity,
    failures,
    stats: nextStats,
  };
}

/**
 * Get uncommitted changed files with normalized forward slashes.
 *
 * @returns Set of relative file paths
 */
function getChangedFiles(): Set<string> {
  const run = (cmd: string, cwd: string = ROOT): string => {
    try {
      return execSync(cmd, {
        cwd,
        encoding: 'utf-8',
        timeout: 10000,
        stdio: ['pipe', 'pipe', 'pipe'],
      }).trim();
    } catch {
      return '';
    }
  };

  const all = [
    run('git diff --name-only HEAD'),
    run('git diff --cached --name-only'),
    run('git ls-files --others --exclude-standard'),
  ]
    .filter(Boolean)
    .join('\n')
    .split('\n')
    .filter(Boolean)
    .map((f) => f.replace(/\\/g, '/'));

  const submoduleChanged = [
    run('git diff --name-only HEAD', CONTENT_SUBMODULE),
    run('git diff --cached --name-only', CONTENT_SUBMODULE),
    run('git ls-files --others --exclude-standard', CONTENT_SUBMODULE),
  ]
    .filter(Boolean)
    .join('\n')
    .split('\n')
    .filter(Boolean)
    .map((f) => f.replace(/\\/g, '/'))
    .map((f) => `src/content/${f}`);

  return new Set([...all, ...submoduleChanged]);
}

/**
 * Filter check result to changed files only.
 *
 * @param result Original check result
 * @param changedFiles Set of changed file paths
 * @returns Filtered check result
 */
function filterToChangedFiles(
  result: CheckResult,
  changedFiles: Set<string>,
): CheckResult {
  const filtered = result.failures.filter((failure) =>
    changedFiles.has((failure.file ?? '').replace(/\\/g, '/')),
  );
  return buildFilteredResult(
    result,
    filtered,
    result.failures.length,
    'total_before_filter',
  );
}

/**
 * Read the `paw:gate:` directives of a file once per run.
 *
 * @param {string} file - Project-relative path from a failure
 * @param {Map<string, IgnoreDirective[]>} cache - Directives by path
 * @returns {Promise<IgnoreDirective[]>} Directives, empty when the path is no file
 */
async function readDirectives(
  file: string,
  cache: Map<string, IgnoreDirective[]>,
): Promise<IgnoreDirective[]> {
  const known = cache.get(file);
  if (known) return known;
  const content = await fs.readFile(path.join(ROOT, file), 'utf-8').catch(() => '');
  const directives = parseIgnoreDirectives(content);
  cache.set(file, directives);
  return directives;
}

/**
 * Drop the failures that a `paw:gate:` directive covers.
 *
 * @param {CheckEntry} entry - Check that reported them
 * @param {CheckResult} result - Check result to filter
 * @param {Map<string, IgnoreDirective[]>} cache - Directives by path
 * @returns {Promise<CheckResult>} Filtered result
 */
async function filterIgnoredFailures(
  entry: CheckEntry,
  result: CheckResult,
  cache: Map<string, IgnoreDirective[]>,
): Promise<CheckResult> {
  if (result.failures.length === 0) return result;
  const kept: CheckResult['failures'] = [];
  for (const failure of result.failures) {
    const file = (failure.file ?? '').replace(/\\/g, '/');
    const directives = await readDirectives(file, cache);
    if (!isIgnored(directives, entry.gate ?? entry.name, failure)) {
      kept.push({ ...failure, file });
    }
  }
  return buildFilteredResult(
    result,
    kept,
    result.failures.length,
    'total_before_ignore',
  );
}

/**
 * Run a check entry; return error placeholder on failure.
 *
 * @param entry Check entry to run
 * @returns Check result
 */
async function runCheck(entry: CheckEntry): Promise<CheckResult> {
  try {
    return await entry.run();
  } catch (err) {
    const error = err as Error;
    return {
      check: entry.name,
      severity: 'critical',
      passed: false,
      failures: [
        {
          file: entry.name,
          rule: 'script-error',
          message: error.message?.substring(0, 200) ?? 'Unknown error',
          suggestion: 'Check script execution manually',
          severity: 'critical',
        },
      ],
      stats: { total_files_checked: 0, violations_found: 1 },
    };
  }
}

async function main(): Promise<void> {
  const changedFiles = changedOnlyMode ? getChangedFiles() : null;
  const ignoreDirectiveCache = new Map<string, IgnoreDirective[]>();
  const modeLabel = changedOnlyMode
    ? `(diff-scoped: ${changedFiles!.size} file(s))`
    : '(full codebase)';
  console.log(`\u{1FA7A} Running Composite Health Check ${modeLabel}...\n`);

  const results: CheckResult[] = [];
  let hasCritical = false;
  let totalViolations = 0;

  for (const check of CHECKS) {
    process.stdout.write(`  \u23f3 ${check.name}... `);
    let result = await runCheck(check);
    if (changedFiles) result = filterToChangedFiles(result, changedFiles);
    result = await filterIgnoredFailures(check, result, ignoreDirectiveCache);

    results.push(result);
    totalViolations += result.failures.length;

    if (!result.passed && result.severity === 'critical') {
      hasCritical = true;
      console.log(`\u274c FAIL (${result.failures.length} issue(s))`);
    } else if (!result.passed) {
      console.log(`\u26a0\ufe0f  WARN (${result.failures.length} issue(s))`);
    } else {
      console.log('\u2705 PASS');
    }
  }

  const report: HealthReport = {
    timestamp: new Date().toISOString(),
    mode: changedOnlyMode ? 'changed-only' : 'full',
    changed_files: changedFiles ? [...changedFiles] : null,
    overall: hasCritical ? 'FAIL' : 'PASS',
    summary: {
      total_checks: CHECKS.length,
      passed: results.filter((r) => r.passed).length,
      failed: results.filter((r) => !r.passed).length,
      total_violations: totalViolations,
      has_critical: hasCritical,
    },
    checks: results,
  };

  console.log('\n' + '\u2500'.repeat(60));
  console.log(`\n\u{1F4CA} Overall: ${report.overall}`);
  console.log(
    `   Checks: ${report.summary.passed}/${report.summary.total_checks} passed`,
  );
  console.log(`   Violations: ${report.summary.total_violations}`);

  if (hasCritical) {
    console.log(
      '\n\u{1F6AB} CRITICAL issues found \u2014 completion is BLOCKED.\n',
    );
    for (const cr of results.filter(
      (r) => r.severity === 'critical' && !r.passed,
    )) {
      console.log(`  \u274c ${cr.check}:`);
      const blocking = cr.failures.filter((f) => f.severity === 'critical');
      for (const f of blocking.slice(0, 10)) {
        console.log(
          `     ${f.file}${typeof f.line === 'number' ? ':' + f.line : ''} \u2014 ${f.message}`,
        );
      }
      if (blocking.length > 10) {
        console.log(`     ... and ${blocking.length - 10} more`);
      }
    }
  }

  console.log('\n---JSON_REPORT_START---');
  console.log(JSON.stringify(report, null, 2));
  console.log('---JSON_REPORT_END---');

  process.exit(hasCritical ? 1 : 0);
}

main().catch((err: Error) => {
  console.error('\u274c Fatal:', err.message);
  process.exit(1);
});
