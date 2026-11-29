/**
 * @fileoverview Bundles the extension client and the language server into `dist/`.
 * @module build
 */
import { build } from 'esbuild';

/** Options both bundles share. */
const shared = { bundle: true, platform: 'node', target: 'node22', format: 'cjs', sourcemap: true, logLevel: 'info' };

await build({ ...shared, entryPoints: ['src/extension.ts'], outfile: 'dist/extension.cjs', external: ['vscode'] });
await build({ ...shared, entryPoints: ['../content-lint/src/main/server.ts'], outfile: 'dist/server.cjs' });
