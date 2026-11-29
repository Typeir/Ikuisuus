/**
 * @fileoverview Language server entry: speaks the protocol over the transport the editor chose.
 * @module main/server
 */
import { createConnection, ProposedFeatures } from 'vscode-languageserver/node';

import { startServer } from '../adapters/lsp/server.ts';

startServer(createConnection(ProposedFeatures.all));
