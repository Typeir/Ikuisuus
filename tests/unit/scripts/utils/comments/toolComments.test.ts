/**
 * @fileoverview Tests the recognition of comments a tool reads.
 *
 * @module tests/unit/scripts/utils/comments/toolComments.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

import { describe, expect, it } from 'vitest';
import { isToolComment } from '../../../../../scripts/utils/comments/toolComments.mjs';

describe('isToolComment', () => {
  it.each([
    '// eslint-disable-next-line no-console',
    '/* eslint-disable no-console */',
    '// @ts-expect-error untyped package',
    '/* @vite-ignore */',
    "/* webpackChunkName: 'sheet' */",
    '/* turbopackIgnore: true */',
    '/* #__PURE__ */',
    '// prettier-ignore',
    '/* v8 ignore next */',
    '// @vitest-environment node',
    '/* paw:gate:antipatterns:any-type ignore-nextline */',
    '/// <reference types="vitest" />',
    '/*! MIT */',
    '/** @license MIT */',
  ])('keeps %s', (comment) => {
    expect(isToolComment(comment)).toBe(true);
  });

  it.each([
    '// eslintless prose',
    '/* Ignores the paw:gate:antipatterns ignore directive */',
    '/* paw:gate:antipatterns ignore because it is fine */',
    '/* The webpack config */',
    '/** Types. */',
  ])('does not keep %s', (comment) => {
    expect(isToolComment(comment)).toBe(false);
  });
});
