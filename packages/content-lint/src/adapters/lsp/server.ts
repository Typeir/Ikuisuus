/**
 * @fileoverview Language server that publishes findings and answers completion,
 * hover, definition and quick-fix requests.
 * @module adapters/lsp/server
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { CodeActionKind, FileChangeType, MarkupKind, TextDocumentSyncKind, TextDocuments, type CodeAction, type Connection, type InitializeResult } from 'vscode-languageserver/node';
import { TextDocument } from 'vscode-languageserver-textdocument';

import { completionsAt } from '../../application/completions.ts';
import { definitionAt, hoverAt } from '../../application/navigation.ts';
import { lineStarts, offsetAt } from '../../application/positions.ts';
import { findProjectRoot, loadConfig } from '../config.ts';
import { openWorkspace, type Workspace } from '../workspace.ts';
import { SOURCE, toCompletionItem, toLspDiagnostic, toLspEdits, toRange } from './convert.ts';

/**
 * A request target resolved to a scanned file.
 *
 * @interface Target
 * @property {Workspace} workspace - Workspace holding the file
 * @property {string} path - Content path of the file
 * @property {readonly number[]} starts - Start offset per line of the open text
 */
interface Target {
  workspace: Workspace;
  path: string;
  starts: readonly number[];
}

/**
 * Wires the lint workspace to a protocol connection.
 *
 * @param {Connection} connection - Connection to the editor
 */
export function startServer(connection: Connection): void {
  const documents = new TextDocuments(TextDocument);
  const workspaces = new Map<string, Workspace>();

  const workspaceFor = (filePath: string): Workspace | null => {
    const root = findProjectRoot(filePath);
    if (root === null) return null;
    const known = workspaces.get(root);
    if (known) return known;
    const opened = openWorkspace(loadConfig(root));
    workspaces.set(root, opened);
    return opened;
  };

  const targetOf = (uri: string): Target | null => {
    if (!uri.startsWith('file:')) return null;
    const filePath = fileURLToPath(uri);
    const workspace = workspaceFor(filePath);
    const path = workspace?.toContentPath(filePath) ?? null;
    const open = documents.get(uri);
    if (!workspace || path === null || !open) return null;
    return { workspace, path, starts: lineStarts(open.getText()) };
  };

  const publish = (uri: string): void => {
    const target = targetOf(uri);
    if (!target) return;
    const diagnostics = target.workspace.lint(target.path).map((diagnostic) => toLspDiagnostic(target.starts, diagnostic));
    void connection.sendDiagnostics({ uri, diagnostics });
  };

  const publishAll = (): void => {
    for (const open of documents.all()) publish(open.uri);
  };

  connection.onInitialize((): InitializeResult => ({
    capabilities: {
      textDocumentSync: TextDocumentSyncKind.Incremental,
      completionProvider: { triggerCharacters: [':', '/', '#', ' '] },
      hoverProvider: true,
      definitionProvider: true,
      codeActionProvider: { codeActionKinds: [CodeActionKind.QuickFix] },
    },
  }));

  documents.onDidChangeContent(({ document }) => {
    if (!document.uri.startsWith('file:')) return;
    const filePath = fileURLToPath(document.uri);
    const workspace = workspaceFor(filePath);
    const path = workspace?.toContentPath(filePath) ?? null;
    if (!workspace || path === null) return;
    workspace.update(path, document.getText());
    publishAll();
  });

  documents.onDidClose(({ document }) => {
    void connection.sendDiagnostics({ uri: document.uri, diagnostics: [] });
    const filePath = document.uri.startsWith('file:') ? fileURLToPath(document.uri) : '';
    const workspace = filePath === '' ? null : workspaceFor(filePath);
    const path = workspace?.toContentPath(filePath) ?? null;
    if (workspace && path !== null && existsSync(filePath)) workspace.update(path, readFileSync(filePath, 'utf8'));
  });

  connection.onDidChangeWatchedFiles(({ changes }) => {
    for (const change of changes) {
      if (!change.uri.startsWith('file:') || documents.get(change.uri)) continue;
      const filePath = fileURLToPath(change.uri);
      const workspace = workspaceFor(filePath);
      const path = workspace?.toContentPath(filePath) ?? null;
      if (!workspace || path === null) continue;
      if (change.type === FileChangeType.Deleted || !existsSync(filePath)) workspace.remove(path);
      else workspace.update(path, readFileSync(filePath, 'utf8'));
    }
    publishAll();
  });

  connection.onCompletion(({ textDocument, position }) => {
    const target = targetOf(textDocument.uri);
    const document = target?.workspace.get(target.path);
    if (!target || !document) return [];
    const offset = offsetAt(target.starts, position);
    return completionsAt(document.text, offset, document.locale, target.workspace.registry()).map((suggestion) => toCompletionItem(target.starts, suggestion));
  });

  connection.onHover(({ textDocument, position }) => {
    const target = targetOf(textDocument.uri);
    const document = target?.workspace.get(target.path);
    if (!target || !document) return null;
    const card = hoverAt(document, offsetAt(target.starts, position), target.workspace.registry(), target.workspace.get);
    return card ? { contents: { kind: MarkupKind.Markdown, value: card.markdown }, range: toRange(target.starts, card.span) } : null;
  });

  connection.onDefinition(({ textDocument, position }) => {
    const target = targetOf(textDocument.uri);
    const document = target?.workspace.get(target.path);
    if (!target || !document) return null;
    const location = definitionAt(document, offsetAt(target.starts, position), target.workspace.registry(), target.workspace.get);
    const destination = location ? target.workspace.get(location.path) : undefined;
    if (!location || !destination) return null;
    return { uri: pathToFileURL(target.workspace.toAbsolutePath(location.path)).toString(), range: toRange(lineStarts(destination.text), location.span) };
  });

  connection.onCodeAction(({ textDocument, range, context }) => {
    const target = targetOf(textDocument.uri);
    if (!target) return [];
    const from = offsetAt(target.starts, range.start);
    const to = offsetAt(target.starts, range.end);
    const actions: CodeAction[] = [];
    for (const diagnostic of target.workspace.lint(target.path)) {
      if (!diagnostic.fix || diagnostic.span.end < from || diagnostic.span.start > to) continue;
      const reported = toLspDiagnostic(target.starts, diagnostic);
      const matching = context.diagnostics.filter((candidate) => candidate.source === SOURCE && candidate.code === reported.code && candidate.range.start.line === reported.range.start.line && candidate.range.start.character === reported.range.start.character);
      actions.push({
        title: diagnostic.fix.title,
        kind: CodeActionKind.QuickFix,
        diagnostics: matching,
        isPreferred: diagnostic.severity === 'error' || diagnostic.severity === 'warning',
        edit: { changes: { [textDocument.uri]: toLspEdits(target.starts, diagnostic.fix.edits) } },
      });
    }
    return actions;
  });

  documents.listen(connection);
  connection.listen();
}
