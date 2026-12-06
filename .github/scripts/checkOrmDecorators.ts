/**
 * ORM Decorators Check
 *
 * @fileoverview Flags MikroORM's own decorators, which read class names that the build minifies.
 *
 * @module .github/scripts/check-orm-decorators
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-06
 */

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import type {
  CheckFailure,
  CheckOptions,
  CheckResult,
} from './health-check-types';
import { listSourceFiles } from './sourceFiles';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

/** Every decorator `@mikro-orm/core` 6 exports; its database packages export them again. */
export const MIKRO_ORM_DECORATORS: ReadonlySet<string> = new Set([
  'AfterCreate',
  'AfterDelete',
  'AfterUpdate',
  'AfterUpsert',
  'BeforeCreate',
  'BeforeDelete',
  'BeforeUpdate',
  'BeforeUpsert',
  'Check',
  'CreateRequestContext',
  'Embeddable',
  'Embedded',
  'EnsureRequestContext',
  'Entity',
  'Enum',
  'Filter',
  'Formula',
  'Index',
  'ManyToMany',
  'ManyToOne',
  'OnInit',
  'OnLoad',
  'OneToMany',
  'OneToOne',
  'PrimaryKey',
  'Property',
  'SerializedPrimaryKey',
  'Transactional',
  'Unique',
]);

/**
 * One use of a MikroORM decorator.
 *
 * @interface DecoratorUse
 * @property {number} line - Line number, from 1
 * @property {string} name - Decorator name
 */
interface DecoratorUse {
  line: number;
  name: string;
}

/**
 * Finds imports, re-exports and namespace uses of MikroORM decorators.
 *
 * @param {string} content - File content
 * @returns {DecoratorUse[]} Uses in source order
 */
export function findOrmDecorators(content: string): DecoratorUse[] {
  if (!content.includes('@mikro-orm/')) return [];
  const source = ts.createSourceFile(
    'file.tsx',
    content,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  );
  const namespaces = new Set<string>();
  const found: DecoratorUse[] = [];
  const add = (node: ts.Node, name: string): void => {
    if (!MIKRO_ORM_DECORATORS.has(name)) return;
    const { line } = source.getLineAndCharacterOfPosition(node.getStart());
    found.push({ line: line + 1, name });
  };
  const isMikroOrm = (specifier?: ts.Expression): boolean =>
    specifier !== undefined &&
    ts.isStringLiteral(specifier) &&
    specifier.text.startsWith('@mikro-orm/');

  const visit = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node) && isMikroOrm(node.moduleSpecifier)) {
      const bindings = node.importClause?.namedBindings;
      if (bindings && ts.isNamespaceImport(bindings)) {
        namespaces.add(bindings.name.text);
      }
      if (bindings && ts.isNamedImports(bindings)) {
        bindings.elements.forEach((item) =>
          add(item, (item.propertyName ?? item.name).text),
        );
      }
    }
    if (
      ts.isExportDeclaration(node) &&
      isMikroOrm(node.moduleSpecifier) &&
      node.exportClause &&
      ts.isNamedExports(node.exportClause)
    ) {
      node.exportClause.elements.forEach((item) =>
        add(item, (item.propertyName ?? item.name).text),
      );
    }
    if (
      ts.isPropertyAccessExpression(node) &&
      ts.isIdentifier(node.expression) &&
      namespaces.has(node.expression.text)
    ) {
      add(node, node.name.text);
    }
    ts.forEachChild(node, visit);
  };

  visit(source);
  return found;
}

/**
 * Execute the orm-decorators check and return a structured result.
 *
 * @param {CheckOptions} [options] - Optional execution context from PAW gates
 * @returns {Promise<CheckResult>} Check result with any violations
 */
export async function runCheck(options?: CheckOptions): Promise<CheckResult> {
  const rootDir = options?.rootDir ?? ROOT;
  const readFile =
    options?.readFile ??
    ((rel: string) => fs.readFile(path.join(rootDir, rel), 'utf-8'));
  const files = options?.files ?? listSourceFiles(rootDir, ['.ts', '.tsx']);
  const contents = await Promise.all(files.map((file) => readFile(file)));
  const failures: CheckFailure[] = [];

  for (const [index, file] of files.entries()) {
    for (const { line, name } of findOrmDecorators(contents[index])) {
      failures.push({
        file: file.replace(/\\/g, '/'),
        line,
        rule: 'no-mikro-orm-decorators',
        message: `MikroORM decorator: ${name}`,
        suggestion:
          'Use the Orm* decorators from src/lib/db/orm/schema; class names are minified in the build',
        severity: 'critical',
      });
    }
  }

  return {
    check: 'orm-decorators',
    severity: failures.length > 0 ? 'critical' : 'info',
    passed: failures.length === 0,
    failures,
    stats: {
      total_files_checked: files.length,
      violations_found: failures.length,
    },
  };
}

/**
 * Standalone entry point.
 *
 * @returns {Promise<void>} Resolves once the result is printed
 */
async function main(): Promise<void> {
  const result = await runCheck();
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.passed ? 0 : 1);
}

if (
  path.normalize(process.argv[1] ?? '') ===
  path.normalize(fileURLToPath(import.meta.url))
) {
  main().catch((err: Error) => {
    console.error('Fatal:', err.message);
    process.exit(1);
  });
}
