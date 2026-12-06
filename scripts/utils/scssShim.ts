/**
 * SCSS Module Shim — preload via --import flag.
 *
 * @fileoverview Registers both ESM and CJS hooks so that .scss and
 * .module.scss imports resolve to inert Proxy objects.
 *
 * @module scripts/utils/scssShim
 * @author Typeir
 * @version 1.2.0
 * @since 2.0.0
 *
 * @example
 * // In package.json scripts:
 * // "my-script": "npx tsx --import ./scripts/utils/scssShim.ts scripts/myScript.ts"
 */

import Module, { register } from 'node:module';

/** ESM loader hook for import statements */
register(new URL('./scssLoader.mjs', import.meta.url));

/**
 * Module with the compile step Node does not declare.
 *
 * @property {(code: string, filename: string) => void} _compile - Runs source text as the module
 */
type CompilableModule = NodeJS.Module & {
  _compile: (code: string, filename: string) => void;
};

/** CJS loaders by extension, which Node does not declare on `Module`. */
const { _extensions: extensions } = Module as unknown as {
  _extensions: Record<
    string,
    (module: CompilableModule, filename: string) => void
  >;
};

extensions['.scss'] = function (module, filename) {
  module._compile(
    [
      "const { getCssModuleLocalIdent } = require('next/dist/build/webpack/config/blocks/css/loaders/getCssModuleLocalIdent');",
      'const resourcePath = __filename;',
      'const getLocalIdent = (exportName) => getCssModuleLocalIdent({ rootContext: process.cwd(), resourcePath }, "", exportName, {});',
      'const proxy = new Proxy({}, {',
      '  get: (_, prop) => {',
      '    if (prop === "__esModule") return true;',
      '    if (prop === "default") return proxy;',
      '    return typeof prop === "string" ? getLocalIdent(prop) : undefined;',
      '  },',
      '});',
      'module.exports = proxy;',
      'module.exports.default = proxy;',
      'module.exports.__esModule = true;',
    ].join('\n'),
    filename,
  );
};
