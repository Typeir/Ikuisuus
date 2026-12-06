/**
 * @fileoverview Tests for the act() warning collector.
 *
 * @module tests/unit/scripts/tests/actWarnings.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createActWarnings } from '../../../setup/actWarnings';

describe('createActWarnings', () => {
  it('throws once with the component name', () => {
    const warnings = createActWarnings();
    const message =
      'An update to %s inside a test was not wrapped in act(...).\n\nWhen testing';
    expect(warnings.record([message, 'Probe'])).toBe(true);
    warnings.record([message, 'Probe']);
    expect(warnings.flush).toThrow(
      /^React act\(\) warning:\nAn update to Probe inside a test was not wrapped in act\(\.\.\.\)\.$/,
    );
    expect(warnings.flush).not.toThrow();
  });

  it('ignores other messages', () => {
    const warnings = createActWarnings();
    expect(warnings.record(['Each child should have a key'])).toBe(false);
    expect(warnings.record([new Error('not wrapped in act(...)')])).toBe(false);
    expect(warnings.flush).not.toThrow();
  });

  it('recognizes every act() message of the installed React', () => {
    const sources = [
      'react/cjs/react.development.js',
      'react-dom/cjs/react-dom-client.development.js',
    ].map((file) => readFileSync(`node_modules/${file}`, 'utf8'));
    const messages = sources
      .flatMap((text) => text.match(/"(?:[^"\\]|\\.)*"/g) ?? [])
      .filter(
        (text) => /\bact\(|`act`/.test(text) && !text.includes('MessageChannel'),
      );
    expect(messages.length).toBeGreaterThanOrEqual(5);
    for (const message of messages) {
      expect(createActWarnings().record([message])).toBe(true);
    }
  });
});
