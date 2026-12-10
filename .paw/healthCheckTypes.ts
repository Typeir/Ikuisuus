/**
 * PAW Health Check Types
 *
 * @fileoverview Type definitions the gates in `.paw/gates/` import.
 *
 * @module .paw/healthCheckTypes
 * @author Typeir
 * @version 1.0.0
 * @since 3.0.0
 */

/**
 * Logical grouping of quality gates, by which a subset can run.
 */
export type GatePort =
  | 'code-quality'
  | 'content-structure'
  | 'test-coverage'
  | 'build-integrity'
  | 'custom';

/**
 * A single quality gate, discovered from `.paw/gates/`.
 *
 * @interface QualityGate
 * @property {string} id - Unique kebab-case identifier
 * @property {string} name - Human-readable display name
 * @property {GatePort} port - Logical grouping
 * @property {'critical' | 'warning'} severity - Base severity when this gate fails
 * @property {string[]} appliesTo - File extensions this gate cares about
 * @property {string[]} [dependsOn] - Gate IDs that must run before this one
 * @property {boolean} [everyFile] - `.pawignore` does not apply to this gate
 * @property {boolean} [deletions] - `changedFiles` also holds deleted paths
 * @property {boolean} [noDirectives] - `paw:gate:` directives do not silence this gate
 * @property {boolean} [approvable] - The user may approve a failing commit in the PAW console
 * @property {(path: string) => readonly string[]} [related] - Files whose findings an edit to `path` can fix
 */
export interface QualityGate {
  readonly id: string;
  readonly name: string;
  readonly port: GatePort;
  readonly severity: 'critical' | 'warning';
  readonly appliesTo: string[];
  readonly dependsOn?: string[];
  readonly everyFile?: boolean;
  readonly deletions?: boolean;
  readonly noDirectives?: boolean;
  readonly approvable?: boolean;
  related?(path: string): readonly string[];
  check(context: GateContext): Promise<GateResult>;
}

/**
 * File lists, mode flags and git state passed to every gate.
 *
 * @interface GateContext
 * @property {string} rootDir - Project root absolute path
 * @property {'full' | 'changed-only'} mode - Execution scope
 * @property {ReadonlySet<string> | null} changedFiles - Changed file paths when scoped
 * @property {boolean} staged - Whether scoped to git staging area only
 */
export interface GateContext {
  readonly rootDir: string;
  readonly mode: 'full' | 'changed-only';
  readonly changedFiles: ReadonlySet<string> | null;
  readonly staged: boolean;

  /**
   * Get files to check, respecting mode and the gate's appliesTo filter.
   *
   * @param {string[]} appliesTo - File extensions the gate cares about
   * @param {string[]} [scanDirs] - Directories to scan (relative to rootDir), defaults to ['src']
   * @returns Matching file paths relative to rootDir
   */
  targetFiles(appliesTo: string[], scanDirs?: string[]): Promise<string[]>;

  /**
   * Read a file's content, cached across gates.
   *
   * @param {string} relativePath - Path relative to rootDir
   * @returns File contents as string
   */
  readFile(relativePath: string): Promise<string>;

  /**
   * Execute a git command relative to rootDir.
   *
   * @param {string} command - Git subcommand (without 'git' prefix)
   * @returns Trimmed stdout
   */
  git(command: string): string;
}

/**
 * Output from a single gate execution.
 *
 * @interface GateResult
 * @property {string} gate - Gate identifier
 * @property {boolean} passed - True if no violations found
 * @property {'critical' | 'warning' | 'info'} severity - Effective severity
 * @property {GateFinding[]} findings - Individual violations
 * @property {GateStats} stats - Execution statistics
 */
export interface GateResult {
  gate: string;
  passed: boolean;
  severity: 'critical' | 'warning' | 'info';
  findings: GateFinding[];
  stats: GateStats;
}

/**
 * A single violation found by a gate.
 *
 * @interface GateFinding
 * @property {string} file - File path relative to project root
 * @property {number} [line] - Line number (1-based)
 * @property {string} rule - Rule identifier within this gate
 * @property {string} message - Human-readable violation description
 * @property {string} [suggestion] - Actionable fix suggestion
 * @property {'critical' | 'warning'} severity - `critical` blocks, `warning` is reported
 * @property {boolean} [indirectFix] - True if this finding cannot be fixed by editing the violated file (e.g. missing test requires creating a new file)
 */
export interface GateFinding {
  file: string;
  line?: number;
  rule: string;
  message: string;
  suggestion?: string;
  severity: 'critical' | 'warning';
  indirectFix?: boolean;
}

/**
 * Execution statistics for a gate run.
 *
 * @interface GateStats
 * @property {number} filesChecked - Number of files examined
 * @property {number} findingsCount - Number of findings
 * @property {number} durationMs - Execution time in milliseconds
 */
export interface GateStats {
  filesChecked: number;
  findingsCount: number;
  durationMs: number;
  [key: string]: number;
}

/**
 * Top-level report produced by the gate orchestrator.
 *
 * @interface HealthReport
 * @property {string} timestamp - ISO timestamp of the run
 * @property {'full' | 'changed-only'} mode - Execution mode
 * @property {string[] | null} changedFiles - Changed file list when scoped
 * @property {'PASS' | 'FAIL'} overall - Aggregate result
 * @property {object} summary - Aggregate counters
 * @property {GateResult[]} gates - Per-gate results
 */
export interface HealthReport {
  timestamp: string;
  mode: 'full' | 'changed-only';
  changedFiles: string[] | null;
  overall: 'PASS' | 'FAIL';
  summary: {
    totalGates: number;
    passed: number;
    failed: number;
    totalFindings: number;
    hasCritical: boolean;
  };
  gates: GateResult[];
}
