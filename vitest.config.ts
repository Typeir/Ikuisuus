/**
 * @fileoverview Root vitest config.
 *
 * @module vitestConfig
 * @author Typeir
 * @version 1.1.0
 * @since 1.0.0
 */

/** @ts-expect-error — react-oxc plugin types are incomplete */
import react from '@vitejs/plugin-react-oxc';
import { readFileSync } from 'fs';
import os from 'os';
import path from 'path';
import { defineConfig } from 'vitest/config';

/**
 * One vitest project as declared in `tests/projects.json`.
 *
 * @typedef {object} TestProject
 * @property {string} name - Project name
 * @property {string[]} include - Globs of the test files it runs
 * @property {string[]} [exclude] - Globs left out of `include`
 * @property {'node' | 'jsdom'} [environment] - Test environment, jsdom when absent
 * @property {number} [testTimeout] - Per-test limit in ms, the vitest default when absent
 * @property {number} [hookTimeout] - Per-hook limit in ms, the vitest default when absent
 * @property {boolean} [exclusive] - Read by the runner: run alone, after every other project
 */
type TestProject = {
  name: string;
  include: string[];
  exclude?: string[];
  environment?: 'node' | 'jsdom';
  testTimeout?: number;
  hookTimeout?: number;
  exclusive?: boolean;
};

/** Project definitions, shared with the runner and the CI matrix. */
const TEST_PROJECTS = JSON.parse(
  readFileSync(path.resolve(__dirname, './tests/projects.json'), 'utf8'),
) as TestProject[];

const CI_MAX_WORKERS = 2;
const LOCAL_MIN_WORKERS = 2;
const LOCAL_MAX_WORKERS = 4;
const LOCAL_CPU_DIVISOR = 4;
const DEFAULT_MAX_OLD_SPACE_MB = 4096;

const detectedCpuCount = os.cpus().length;
const localWorkerCount = Math.min(
  LOCAL_MAX_WORKERS,
  Math.max(LOCAL_MIN_WORKERS, Math.floor(detectedCpuCount / LOCAL_CPU_DIVISOR)),
);
const defaultMaxWorkers = process.env.CI ? CI_MAX_WORKERS : localWorkerCount;

const parsedMaxWorkers = Number.parseInt(
  process.env.TEST_MAX_WORKERS ?? '',
  10,
);
const maxWorkers = Number.isNaN(parsedMaxWorkers)
  ? defaultMaxWorkers
  : Math.max(1, parsedMaxWorkers);

const parsedMaxOldSpaceMb = Number.parseInt(
  process.env.TEST_MAX_OLD_SPACE_MB ?? '',
  10,
);
const maxOldSpaceMb = Number.isNaN(parsedMaxOldSpaceMb)
  ? DEFAULT_MAX_OLD_SPACE_MB
  : Math.max(1024, parsedMaxOldSpaceMb);

/**
 * Mirrors `scripts/build/glslRawLoader.cjs`
 */
const glslSourcePlugin = {
  name: 'glsl-source',
  enforce: 'pre' as const,
  transform(code: string, id: string) {
    if (!id.endsWith('.glsl')) return null;
    return { code: `export default ${JSON.stringify(code)};`, map: null };
  },
};

/** Shared test settings inherited by all projects via `extends: true` */
export default defineConfig({
  plugins: [react(), glslSourcePlugin],
  clearScreen: false,
  logLevel: 'warn',
  css: {
    preprocessorOptions: {
      scss: {},
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    environmentOptions: {
      jsdom: {
        resources: 'usable',
        pretendToBeVisual: true,
      },
    },
    setupFiles: ['./tests/setup/vitest.setup.ts'],
    clearMocks: true,
    restoreMocks: true,
    pool: 'forks',
    maxWorkers,
    execArgv: [`--max-old-space-size=${maxOldSpaceMb}`],
    server: {
      deps: {
        inline: ['next-intl'],
      },
    },
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/**/*.d.ts',
        'src/**/*.config.{ts,js}',
        'src/**/index.{ts,tsx}',
      ],
      thresholds: {
        statements: 70,
        branches: 60,
        functions: 70,
        lines: 70,
      },
    } as any,
    projects: TEST_PROJECTS.map((project) => ({
      extends: true as const,
      test: {
        name: project.name,
        include: project.include,
        ...(project.exclude ? { exclude: project.exclude } : {}),
        ...(project.environment ? { environment: project.environment } : {}),
        ...(project.testTimeout ? { testTimeout: project.testTimeout } : {}),
        ...(project.hookTimeout ? { hookTimeout: project.hookTimeout } : {}),
      },
    })),
  },
  resolve: {
    alias: {
      'server-only': path.resolve(__dirname, './tests/setup/serverOnlyStub.ts'),
      '@': path.resolve(__dirname, './src'),
      '@/lib': path.resolve(__dirname, './src/lib'),
      '@/app': path.resolve(__dirname, './src/app'),
      '@scripts': path.resolve(__dirname, './scripts'),
      '@tests': path.resolve(__dirname, './tests'),
    },
  },
});
