/**
 * Test Mirror
 *
 * @fileoverview Maps a source file to its mirrored test.
 *
 * @module testMirror
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-06
 */

/** Source files that need no test. */
const EXCLUDED_PATTERNS = [
  /\.d\.ts$/,
  /\.config\.(ts|js)$/,
  /\/index\.(ts|tsx)$/,
  /\.module\.(scss|css)$/,
  /\.stories\.(ts|tsx)$/,
  /\/types\.(ts|tsx)$/,
];

/** Shape of a test file that vitest runs. */
const TEST_FILE = /^tests\/(unit|integration)\/(.+)\.test\.(ts|tsx)$/;

/**
 * Tells whether a file must have a mirrored test.
 *
 * @param {string} file - Root-relative path with forward slashes
 * @returns {boolean} True for TypeScript below `src` that is not excluded
 */
export function needsMirror(file: string): boolean {
  return (
    /^src\/.*\.(ts|tsx)$/.test(file) &&
    !EXCLUDED_PATTERNS.some((pattern) => pattern.test(file))
  );
}

/**
 * Tells whether a file is a test that vitest runs.
 *
 * @param {string} file - Root-relative path with forward slashes
 * @returns {boolean} True for unit and integration tests
 */
export function isTestFile(file: string): boolean {
  return TEST_FILE.test(file);
}

/**
 * Lists the places a source file's test may be.
 *
 * @param {string} file - Root-relative source path with forward slashes
 * @returns {string[]} Root-relative test paths, best first
 */
export function mirrorCandidates(file: string): string[] {
  const base = file.replace(/\.(ts|tsx)$/, '');
  return ['unit', 'integration'].flatMap((kind) =>
    ['ts', 'tsx'].map((ext) => `tests/${kind}/${base}.test.${ext}`),
  );
}

/**
 * Lists the source files a test may mirror.
 *
 * @param {string} test - Root-relative test path with forward slashes
 * @returns {string[]} Root-relative source paths, empty when the path is not a test
 */
export function mirroredSources(test: string): string[] {
  const match = TEST_FILE.exec(test);
  return match ? ['ts', 'tsx'].map((ext) => `${match[2]}.${ext}`) : [];
}
