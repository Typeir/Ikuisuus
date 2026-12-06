/**
 * @fileoverview Tests for the secrets gate and its tracked pattern list.
 * @remarks Every credential here is made up and assembled at run time, so the
 * gate does not report this file.
 *
 * @module tests/unit/scripts/paw/secretsGate.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { gate } from '../../../../.paw/gates/secrets.gate';
import type { GateResult } from '../../../../.paw/healthCheckTypes';

const LIST = '.paw/gates/secretPatterns.json';
const EXTRA = '.paw/git-hooks/.patterns';
const WORD = ['Tu', 'lip', 'Barn', '4821', '!'].join('');
const PHRASE = ['three', 'made', 'up', 'words'].join(' ');
const HEX = '0123456789abcdef'.repeat(4);
const ALNUM = 'aB3dE5gH7jK9'.repeat(5);
const DASHES = '-'.repeat(5);

let root: string;

/**
 * Writes a file into the scratch project.
 *
 * @param {string} file - Project-relative path.
 * @param {string | Buffer} content - File content.
 */
function put(file: string, content: string | Buffer): void {
  writeFileSync(join(root, file), content);
}

/**
 * Runs the gate over files of the scratch project.
 *
 * @param {string[]} files - Project-relative paths.
 * @returns {Promise<GateResult>} Gate result.
 */
function run(files: string[]): Promise<GateResult> {
  return gate.check({
    rootDir: root,
    mode: 'changed-only',
    changedFiles: new Set(files),
    staged: false,
    targetFiles: async (suffixes) =>
      files.filter((file) => suffixes.some((suffix) => file.endsWith(suffix))),
    readFile: async (file) => readFileSync(join(root, file), 'utf-8'),
    git: () => '',
  });
}

/**
 * Scans one text and checks that no finding repeats the credential.
 *
 * @param {string} text - File content.
 * @param {string} [file] - Project-relative path.
 * @returns {Promise<string[]>} Findings as `line rule`.
 */
async function found(text: string, file = 'sample.ts'): Promise<string[]> {
  put(file, text);
  const result = await run([file]);
  expect(JSON.stringify(result)).not.toContain(WORD);
  expect(JSON.stringify(result)).not.toContain(HEX);
  expect(JSON.stringify(result)).not.toContain(ALNUM);
  expect(result.passed).toBe(result.findings.length === 0);
  return result.findings.map(({ line, rule }) => `${line} ${rule}`);
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'ik-secrets-'));
  mkdirSync(join(root, '.paw', 'gates'), { recursive: true });
  mkdirSync(join(root, '.paw', 'git-hooks'));
  cpSync(LIST, join(root, LIST));
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe('secrets gate: passwords', () => {
  it.each([
    ['hashPassword argument', `hashPassword('${WORD}');`],
    ['verifyPassword argument', `verifyPassword("${WORD}", hash);`],
    ['object property', `login({ username: 'admin', password: '${WORD}' });`],
    ['quoted property', `{ "adminPassword": "${WORD}" }`],
    ['constant', `const password = '${WORD}';`],
    ['named constant', `const DEFAULT_ADMIN_PASSWORD: string = '${WORD}';`],
    ['default value', `const { password = '${WORD}' } = options;`],
    ['template literal', `const password = \`${WORD}\`;`],
    ['passphrase', `const password = '${PHRASE}';`],
    [
      'environment fallback',
      `const secret = process.env.ADMIN_PASSWORD || '${WORD}';`,
    ],
    [
      'bracket fallback',
      `const secret = process.env['ADMIN_PASSWORD'] ?? '${WORD}';`,
    ],
    [
      'argument fallback',
      `const password = getArgValue('--password') ?? '${WORD}';`,
    ],
    ['variable fallback', `const password = given || '${WORD}';`],
    ['command flag', `npm run seed-admin -- --password ${WORD}`],
    ['dotenv line', `ADMIN_PASSWORD=${WORD}`],
    ['commented dotenv line', `# ADMIN_PASSWORD=${WORD}`],
  ])('reports a %s', async (_shape, line) => {
    const findings = await found(`\n${line}\n`);
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatch(/^2 (password|env)-/);
  });

  it.each([
    [2, `hashPassword(\n  '${WORD}',\n);`],
    [2, `const password =\n  '${WORD}';`],
    [2, `const password = getArgValue('--password') ??\n  '${WORD}';`],
  ])('reports line %i of a value on its own line', async (line, text) => {
    expect(await found(text)).toEqual([
      expect.stringMatching(new RegExp(`^${line} password-`)),
    ]);
  });

  it.each([
    ['property', `{ passwordHash: '${HEX}' }`],
    ['column', `{ "password_hash": "${HEX}" }`],
    ['second argument', `verifyPassword(given, '${HEX}')`],
    ['expected digest', `expect(hashPassword(given)).toBe('${HEX}')`],
    ['bcrypt hash', `seed('${['', '2b', '10', ALNUM].join('$')}')`],
  ])('reports a password hash as %s', async (_shape, line) => {
    expect(await found(line)).toContain('1 password-hash');
  });

  it('reports both values of a verifyPassword call', async () => {
    expect(await found(`verifyPassword('${WORD}', '${HEX}')`)).toEqual([
      '1 password-hash',
      '1 password-argument',
    ]);
  });

  it.each([
    ['marked fakes', `hashPassword('fake-admin-password')`],
    ['other markers', `{ password: 'test-one', adminPassword: 'example-two' }`],
    ['a repeated character', `{ passwordHash: '${'a'.repeat(64)}' }`],
    ['interpolation', 'const password = `${prefix}-rest`;'],
    ['a usage line', 'npm run seed-admin -- --password <password>'],
    ['a type', 'interface Login { password: string; passwordHash: string }'],
    ['a variable', 'login({ username, password: given.password });'],
    ['an input', '<input type="password" name="password" />'],
    ['a label', '{ "passwordPlaceholder": "Password" }'],
    ['a digest of something else', `const checksum = '${HEX}';`],
  ])('accepts %s', async (_what, line) => {
    expect(await found(line)).toEqual([]);
  });
});

describe('secrets gate: keys, tokens and URLs', () => {
  it.each([
    ['private-key', `${DASHES}BEGIN RSA PRIVATE KEY${DASHES}`],
    ['private-key', `${DASHES}BEGIN PRIVATE KEY${DASHES}`],
    ['aws-key', `AKIA${'Q7'.repeat(8)}`],
    ['github-token', `ghp_${ALNUM}`],
    ['github-token', `github_pat_${ALNUM}`],
    ['gitlab-token', `glpat-${ALNUM}`],
    ['ai-provider-key', `sk-${ALNUM}`],
    ['ai-provider-key', `sk-ant-${ALNUM}`],
    ['google-key', `AIza${ALNUM.slice(0, 35)}`],
    ['slack-token', `xoxb-${ALNUM}`],
    ['discord-webhook', `https://discord.com/api/webhooks/12345/${ALNUM}`],
    ['stripe-key', `sk_live_${ALNUM}`],
    ['npm-token', `npm_${ALNUM.slice(0, 36)}`],
    ['npm-token', `//registry.npmjs.org/:_authToken=${ALNUM}`],
    ['vercel-token', `vercel_blob_rw_${ALNUM}`],
    ['sendgrid-key', `SG.${ALNUM}.${ALNUM}`],
    ['jwt', `eyJ${ALNUM}.eyJ${ALNUM}.${ALNUM}`],
    ['url-credentials', `postgres://admin:${WORD}@db.invalid:5432/app`],
    ['url-credentials', `redis://:${WORD}@localhost.invalid/0`],
    ['secret-literal', `const apiKey = '${ALNUM}';`],
    ['secret-literal', `{ 'x-webhook-secret': '${ALNUM}' }`],
    ['secret-literal', `const token = env.JWT_SECRET ?? '${ALNUM}';`],
    ['env-assignment', `export DEPLOY_TOKEN=${ALNUM}`],
  ])('reports %s', async (rule, line) => {
    expect(await found(line)).toContain(`1 ${rule}`);
  });

  it.each([
    'postgres://postgres:postgres@localhost:5432/app',
    'http://user:pass-word@127.0.0.1/',
    'https://example.invalid/path?at=10:30@noon',
    "process.env.REVALIDATION_SECRET = 'test-secret-123';",
    'DEPLOY_TOKEN=${{ secrets.DEPLOY_TOKEN }}',
    '//registry.npmjs.org/:_authToken=${NPM_TOKEN}',
  ])('accepts %s', async (line) => {
    expect(await found(line)).toEqual([]);
  });
});

describe('secrets gate: files', () => {
  it.each(['.env.example', 'server.pem', 'scripts.build.ts', 'LICENSE'])(
    'scans %s',
    async (file) => {
      expect(await found(`password: '${WORD}'`, file)).toHaveLength(1);
    },
  );

  it('skips directories and binary files, and counts what it read', async () => {
    mkdirSync(join(root, 'submodule'));
    put('image.png', Buffer.from([0x89, 0x50, 0, 1]));
    put('a.ts', 'export {};');
    const result = await run(['submodule', 'image.png', 'a.ts']);
    expect(result.passed).toBe(true);
    expect(result.stats.filesChecked).toBe(1);
  });
});

describe('secrets gate: pattern lists', () => {
  /**
   * Encodes a text for the extra list.
   *
   * @param {string} text - Literal text.
   * @returns {string} Base64 line.
   */
  const encode = (text: string) => Buffer.from(text).toString('base64');

  it.each([
    ['is empty', '{ "patterns": [], "accepted": [] }', 'has no patterns'],
    ['has no pattern key', '{}', 'has no patterns'],
    ['is not JSON', '{ nope', 'JSON'],
    ['lacks a regex', '{ "patterns": [{ "rule": "r" }] }', 'without rule'],
    [
      'has a broken regex',
      '{ "patterns": [{ "rule": "r", "label": "l", "regex": "(" }] }',
      'Invalid regular expression',
    ],
    [
      'accepts everything by mistake',
      '{ "patterns": [{ "rule": "r", "label": "l", "regex": "x" }], "accepted": [{}] }',
      'accepted entry without regex',
    ],
  ])('fails when the tracked list %s', async (_why, list, message) => {
    put(LIST, list);
    await expect(run([])).rejects.toThrow(message);
  });

  it('fails when the tracked list is missing', async () => {
    rmSync(join(root, LIST));
    await expect(run([])).rejects.toThrow('ENOENT');
  });

  it('adds the texts of the extra list to the tracked patterns', async () => {
    put(EXTRA, `${encode('$ecret Place!')}\r\n\r\n${encode('codename')}\n`);
    expect(await found('at the $ECRET place!now\nCodename\ncodenames')).toEqual(
      ['1 restricted-pattern', '2 restricted-pattern'],
    );
    expect(await found(`password: '${WORD}'`)).toEqual(['1 password-literal']);
  });

  it.each([
    ['is not base64', 'not base64!', 'is not base64'],
    ['is not UTF-8', Buffer.from([0xff, 0xfe]).toString('base64'), 'not UTF-8'],
    ['decodes to nothing', encode('  '), 'decodes to nothing'],
  ])('fails when a line of the extra list %s', async (_why, line, message) => {
    put(EXTRA, `${encode('fine')}\n${line}\n`);
    await expect(run([])).rejects.toThrow(message);
    await expect(run([])).rejects.toThrow(`${EXTRA}:2`);
  });

  it('fails when the extra list cannot be read', async () => {
    mkdirSync(join(root, EXTRA));
    await expect(run([])).rejects.toThrow('EISDIR');
  });
});
