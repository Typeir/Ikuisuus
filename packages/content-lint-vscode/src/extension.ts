/**
 * @fileoverview VS Code client that starts the content lint language server for
 * markdown content files.
 * @module extension
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */
import { commands, workspace, type ExtensionContext } from 'vscode';
import { LanguageClient, TransportKind, type LanguageClientOptions, type ServerOptions } from 'vscode-languageclient/node';

/** Running client, undefined before activation and after shutdown. */
let client: LanguageClient | undefined;

/**
 * Starts the language server and registers the restart command.
 *
 * @param {ExtensionContext} context - Extension context supplied by the editor
 * @returns {Promise<void>} Settles when the server is ready
 */
export async function activate(context: ExtensionContext): Promise<void> {
  const module = context.asAbsolutePath('dist/server.cjs');
  const serverOptions: ServerOptions = {
    run: { module, transport: TransportKind.ipc },
    debug: { module, transport: TransportKind.ipc, options: { execArgv: ['--inspect=6019'] } },
  };
  const watcher = workspace.createFileSystemWatcher('**/*.{mdx,md}');
  const clientOptions: LanguageClientOptions = {
    documentSelector: [
      { scheme: 'file', pattern: '**/*.mdx' },
      { scheme: 'file', pattern: '**/*.md' },
    ],
    synchronize: { fileEvents: watcher },
  };
  client = new LanguageClient('ikuisuusContentLint', 'Ikuisuus Content Lint', serverOptions, clientOptions);
  context.subscriptions.push(
    watcher,
    commands.registerCommand('ikuisuusContentLint.restart', () => client?.restart()),
  );
  await client.start();
}

/**
 * Stops the language server.
 *
 * @returns {Promise<void> | undefined} Settles when the server has stopped
 */
export function deactivate(): Promise<void> | undefined {
  return client?.stop();
}
