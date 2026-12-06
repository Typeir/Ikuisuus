/**
 * @fileoverview Vitest configuration for the content lint package.
 * @module vitest.config
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */
import { defineConfig } from 'vitest/config';

/** Runs the package tests in Node. */
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
