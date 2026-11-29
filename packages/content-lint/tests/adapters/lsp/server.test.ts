/**
 * @fileoverview Tests the language server over in-memory streams.
 * @module tests/adapters/lsp/server.test
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PassThrough } from 'node:stream';
import { pathToFileURL } from 'node:url';

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createProtocolConnection, StreamMessageReader, StreamMessageWriter, type ProtocolConnection } from 'vscode-languageserver-protocol/node';
import { createConnection, type Diagnostic } from 'vscode-languageserver/node';

import { startServer } from '../../../src/adapters/lsp/server.ts';
import { diskProject } from '../../helpers/fixture.ts';

/** Text of the probe file. */
const TEXT = 'It is stunned by [# kw:stunned #] near [x](/rules/conditions#blinded). [# kw:condition:';

describe('startServer', () => {
  const root = diskProject({ 'en/spells/probe.spell.mdx': TEXT });
  const file = join(root, 'content', 'en', 'spells', 'probe.spell.mdx');
  const uri = pathToFileURL(file).toString();
  const published: Diagnostic[][] = [];
  let client: ProtocolConnection;

  beforeAll(async () => {
    const up = new PassThrough();
    const down = new PassThrough();
    startServer(createConnection(new StreamMessageReader(up), new StreamMessageWriter(down)));
    client = createProtocolConnection(new StreamMessageReader(down), new StreamMessageWriter(up));
    client.onNotification('textDocument/publishDiagnostics', (params: { uri: string; diagnostics: Diagnostic[] }) => {
      if (params.uri === uri) published.push(params.diagnostics);
    });
    client.listen();
    await client.sendRequest('initialize', { processId: null, rootUri: null, capabilities: {} });
    await client.sendNotification('initialized', {});
    await client.sendNotification('textDocument/didOpen', { textDocument: { uri, languageId: 'mdx', version: 1, text: readFileSync(file, 'utf8') } });
    await vi.waitFor(() => expect(published.length).toBeGreaterThan(0));
  });

  afterAll(() => client.dispose());

  it('publishes findings for an opened file', () => {
    expect(published[0]?.map((diagnostic) => diagnostic.code).sort()).toEqual(['keyword/bare-term', 'keyword/unresolved', 'link/to-keyword', 'token/unterminated']);
  });

  it('completes keyword values at the cursor', async () => {
    const items = (await client.sendRequest('textDocument/completion', { textDocument: { uri }, position: { line: 0, character: TEXT.length } })) as { label: string }[];
    expect(items.map((item) => item.label).sort()).toEqual(['banishment', 'blinded', 'stunned']);
  });

  it('answers hover and definition for a link target', async () => {
    const position = { line: 0, character: TEXT.indexOf('/rules/conditions') + 2 };
    const definition = (await client.sendRequest('textDocument/definition', { textDocument: { uri }, position })) as { uri: string; range: { start: { line: number } } };
    expect(definition.uri).toMatch(/conditions\.rule\.mdx$/);
    expect(definition.range.start.line).toBe(6);
    expect(await client.sendRequest('textDocument/hover', { textDocument: { uri }, position: { line: 0, character: 0 } })).toBeNull();
  });

  it('offers a quick fix for each fixable finding in range', async () => {
    const actions = (await client.sendRequest('textDocument/codeAction', {
      textDocument: { uri },
      range: { start: { line: 0, character: 0 }, end: { line: 0, character: TEXT.length } },
      context: { diagnostics: published[0] ?? [] },
    })) as { title: string; diagnostics: Diagnostic[] }[];
    expect(actions.map((action) => action.title)).toEqual(['Convert to a keyword', 'Point at namespace "condition"', 'Convert the link to a keyword']);
    expect(actions.every((action) => action.diagnostics.length === 1)).toBe(true);
  });

  it('republishes after an edit', async () => {
    const before = published.length;
    await client.sendNotification('textDocument/didChange', { textDocument: { uri, version: 2 }, contentChanges: [{ text: 'Clean prose.' }] });
    await expect.poll(() => published.length).toBeGreaterThan(before);
    expect(published.at(-1)).toEqual([]);
  });
});
