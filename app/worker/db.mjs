import { Client } from 'pg';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Checks whether a database backend (Hyperdrive or test runner) is available.
 * @param {Record<string, any>} env
 * @returns {boolean}
 */
export function hasDatabase(env) {
  return Boolean(env?.HYPERDRIVE?.connectionString || typeof env?.__dbRunner === 'function');
}

/**
 * Executes `fn` inside a PostgreSQL transaction scoped to `myfitpenpal_app` (`NOBYPASSRLS`)
 * and `app.current_user_id = userId`, guaranteeing strict RLS isolation on every query.
 * @template T
 * @param {Record<string, any>} env
 * @param {string} userId
 * @param {(client: { query: (sql: string, params?: any[]) => Promise<{ rows: any[], rowCount?: number | null }> }) => Promise<T>} fn
 * @returns {Promise<T>}
 */
export async function withUserTransaction(env, userId, fn) {
  if (!UUID_PATTERN.test(String(userId || ''))) {
    throw new Error('invalid_user_id');
  }
  if (typeof env?.__dbRunner === 'function') {
    return env.__dbRunner(userId, fn);
  }
  const connectionString = env?.HYPERDRIVE?.connectionString;
  if (!connectionString) {
    throw new Error('db_not_configured');
  }
  const client = new Client({ connectionString });
  await client.connect();
  try {
    await client.query('BEGIN');
    await client.query('SET LOCAL ROLE myfitpenpal_app');
    await client.query(`SELECT set_config('app.current_user_id', $1, true)`, [userId]);
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    await client.end().catch(() => {});
  }
}

/**
 * Executes a read-only catalog query under `myfitpenpal_app` (`NOBYPASSRLS`).
 * @template T
 * @param {Record<string, any>} env
 * @param {(client: { query: (sql: string, params?: any[]) => Promise<{ rows: any[] }> }) => Promise<T>} fn
 * @returns {Promise<T>}
 */
export async function withCatalogRead(env, fn) {
  if (typeof env?.__dbRunner === 'function') {
    return env.__dbRunner(null, fn);
  }
  const connectionString = env?.HYPERDRIVE?.connectionString;
  if (!connectionString) {
    throw new Error('db_not_configured');
  }
  const client = new Client({ connectionString });
  await client.connect();
  try {
    await client.query('BEGIN');
    await client.query('SET LOCAL ROLE myfitpenpal_app');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    await client.end().catch(() => {});
  }
}

/**
 * Server-only connection helper strictly for the Cloudflare Cron push scheduler.
 * Never call this from HTTP request handlers — HTTP routes MUST use `withUserTransaction`.
 * @template T
 * @param {Record<string, any>} env
 * @param {(client: { query: (sql: string, params?: any[]) => Promise<{ rows: any[], rowCount?: number | null }> }) => Promise<T>} fn
 * @returns {Promise<T>}
 */
export async function withSchedulerConnection(env, fn) {
  if (typeof env?.__schedulerDbRunner === 'function') {
    return env.__schedulerDbRunner(fn);
  }
  const connectionString = env?.HYPERDRIVE?.connectionString;
  if (!connectionString) {
    throw new Error('db_not_configured');
  }
  const client = new Client({ connectionString });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end().catch(() => {});
  }
}
