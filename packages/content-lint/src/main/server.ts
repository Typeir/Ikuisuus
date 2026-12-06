/**
 * @fileoverview Language server entry that speaks the protocol over the
 * transport the editor chose.
 * @module main/server
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */
import { createConnection, ProposedFeatures } from 'vscode-languageserver/node';

import { startServer } from '../adapters/lsp/server.ts';

startServer(createConnection(ProposedFeatures.all));
