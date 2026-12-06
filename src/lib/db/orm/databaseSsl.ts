/**
 * @fileoverview TLS setting of the PostgreSQL connection.
 *
 * @module lib/db/orm/databaseSsl
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

/**
 * Returns the `ssl` option of the PostgreSQL driver.
 *
 * @returns {false | { rejectUnauthorized: true }} False when `DATABASE_SSL` is `false`, else TLS with a verified certificate.
 */
export function databaseSsl(): false | { rejectUnauthorized: true } {
  return process.env.DATABASE_SSL === 'false'
    ? false
    : { rejectUnauthorized: true };
}
