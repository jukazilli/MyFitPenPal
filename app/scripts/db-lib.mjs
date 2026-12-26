import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const ADVISORY_LOCK_KEY = 70372001;

/**
 * Resolves target environment name from CLI flags (`--env=dev|staging|test|prod|production`).
 * @param {readonly string[]} argv
 * @returns {'dev' | 'test' | 'production'}
 */
export function parseEnvFlag(argv) {
  for (const arg of argv) {
    if (!arg.startsWith('--env=')) {
      continue;
    }
    const raw = arg.slice('--env='.length).trim().toLowerCase();
    if (raw === 'dev' || raw === 'staging') {
      return 'dev';
    }
    if (raw === 'test') {
      return 'test';
    }
    if (raw === 'prod' || raw === 'production') {
      return 'production';
    }
    throw new Error(`Ambiente inválido em --env=${raw}. Use: dev | staging | test | production`);
  }
  return 'dev';
}

/**
 * Maps environment name to local dotenv filename.
 * @param {'dev' | 'test' | 'production'} envName
 * @returns {string}
 */
export function resolveEnvFilename(envName) {
  switch (envName) {
    case 'test':
      return '.env.test';
    case 'production':
      return '.env.production';
    default:
      return '.env';
  }
}

/**
 * Loads the environment file for `envName` from `appDir` without overriding existing process env vars.
 * @param {string} appDir
 * @param {'dev' | 'test' | 'production'} envName
 * @returns {string | null}
 */
export function loadAppEnv(appDir, envName = 'dev') {
  const filename = resolveEnvFilename(envName);
  const envPath = path.join(path.resolve(appDir), filename);
  if (!fs.existsSync(envPath)) {
    return null;
  }
  const keys = ['DATABASE_URL', 'DATABASE_URL_DIRECT'];
  const snapshot = new Map(keys.map((key) => [key, process.env[key]]));
  process.loadEnvFile(envPath);
  for (const [key, prev] of snapshot.entries()) {
    if (prev !== undefined) {
      process.env[key] = prev;
    }
  }
  return envPath;
}

/**
 * Derives a direct (non-PgBouncer) Neon URL from a pooled `-pooler` hostname.
 * @param {string} pooledUrl
 * @returns {string}
 */
export function deriveDirectDatabaseUrl(pooledUrl) {
  const parsed = new URL(pooledUrl);
  parsed.hostname = parsed.hostname.replace(/-pooler(?=\.)/, '');
  return parsed.toString();
}

/**
 * Normalizes a Neon PostgreSQL URL for `node-postgres` (`pg`):
 * validates protocol, strips `channel_binding`, and enforces `sslmode=verify-full`
 * when `sslmode` is missing or `require`.
 * @param {string} rawUrl
 * @returns {string}
 */
export function normalizePgConnectionString(rawUrl) {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'postgres:' && parsed.protocol !== 'postgresql:') {
    throw new Error('URL de banco de dados inválida: esperado postgresql:// ou postgres://.');
  }
  parsed.searchParams.delete('channel_binding');
  const sslMode = parsed.searchParams.get('sslmode');
  if (sslMode === 'require' || sslMode === null) {
    parsed.searchParams.set('sslmode', 'verify-full');
  }
  return parsed.toString();
}

/**
 * Masks password inside a PostgreSQL connection string for safe terminal output.
 * @param {string} rawUrl
 * @returns {string}
 */
export function maskDatabaseUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.password !== '') {
      parsed.password = '***';
    }
    return parsed.toString();
  } catch {
    return '[invalid-database-url]';
  }
}

/**
 * Resolves pooled and direct connection strings from environment variables.
 * @param {NodeJS.ProcessEnv} env
 * @param {string} envFilename
 * @returns {{ pooledUrl: string; directUrl: string }}
 */
export function resolveDatabaseConfig(env = process.env, envFilename = '.env') {
  const pooledRaw = env.DATABASE_URL?.trim();
  const directRaw = env.DATABASE_URL_DIRECT?.trim();

  if (!pooledRaw && !directRaw) {
    throw new Error(
      `DATABASE_URL não configurada ou vazia. Cole a connection string owner do Neon PostgreSQL em app/${envFilename}.`,
    );
  }

  const pooledUrl = pooledRaw || directRaw || '';
  const directUrl = directRaw || deriveDirectDatabaseUrl(pooledUrl);
  return { pooledUrl, directUrl };
}

/**
 * Strips ONLY an outer `BEGIN;` (optionally preceded by `--` comment/blank lines)
 * and a trailing `COMMIT;` so migrations run atomically inside the migrator's transaction.
 * @param {string} sql
 * @returns {string}
 */
export function stripOuterTransaction(sql) {
  const normalized = sql.replace(/\r\n/g, '\n');
  const beginMatch = normalized.match(/^((?:[ \t]*--[^\n]*\n|[ \t]*\n)*)[ \t]*BEGIN[ \t]*;[ \t]*\n?/i);
  const commitMatch = normalized.match(/\n?[ \t]*COMMIT[ \t]*;[ \t]*(?:\n[ \t]*)*$/i);
  if (!beginMatch || !commitMatch) {
    return normalized;
  }
  const withoutBegin = beginMatch[1] + normalized.slice(beginMatch[0].length);
  return withoutBegin.replace(/\n?[ \t]*COMMIT[ \t]*;[ \t]*(?:\n[ \t]*)*$/i, '\n');
}

export function getDefaultMigrationsDir() {
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  return path.resolve(currentDir, '../db');
}

function sha256Hex(content) {
  return crypto.createHash('sha256').update(content, 'utf8').digest('hex');
}

/**
 * Discovers ordered `*.sql` migrations and computes SHA-256 checksums over normalized LF content.
 * @param {string} dir
 */
export function discoverMigrations(dir = getDefaultMigrationsDir()) {
  if (!fs.existsSync(dir)) {
    throw new Error(`Diretório de migrações não encontrado: ${dir}`);
  }
  const files = fs
    .readdirSync(dir)
    .filter((name) => name.endsWith('.sql'))
    .sort((a, b) => a.localeCompare(b));

  return files.map((filename) => {
    const filePath = path.join(dir, filename);
    const sql = fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');
    const version = filename.split('_')[0] ?? filename.replace(/\.sql$/, '');
    return {
      version,
      filename,
      filePath,
      sql,
      checksumSha256: sha256Hex(sql),
    };
  });
}

/**
 * Creates a TLS-verified direct `pg.Client` suitable for schema migrations against Neon.
 * @param {string} rawConnectionString
 */
export function createDirectClient(rawConnectionString) {
  return new pg.Client({
    connectionString: normalizePgConnectionString(rawConnectionString),
    ssl: { rejectUnauthorized: true },
    connectionTimeoutMillis: 15_000,
    query_timeout: 30_000,
  });
}

async function ensureMigrationsTable(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version text PRIMARY KEY,
      filename text NOT NULL,
      checksum_sha256 text NOT NULL,
      applied_at timestamptz NOT NULL DEFAULT now()
    );
  `);
}

async function readAppliedMigrations(client) {
  const existsRes = await client.query(`
    SELECT EXISTS (
      SELECT 1
      FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = 'schema_migrations'
    ) AS exists;
  `);
  if (!existsRes.rows[0]?.exists) {
    return [];
  }

  const res = await client.query(`
    SELECT version, filename, checksum_sha256, applied_at
    FROM schema_migrations
    ORDER BY version ASC;
  `);

  return res.rows.map((row) => ({
    version: row.version,
    filename: row.filename,
    checksumSha256: row.checksum_sha256,
    appliedAtIso: row.applied_at.toISOString(),
  }));
}

export async function getMigrationStatus(client, migrationsDir = getDefaultMigrationsDir()) {
  const infoRes = await client.query(`
    SELECT version() AS server_version, current_user AS current_user;
  `);
  const roleRes = await client.query(`
    SELECT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'myfitpenpal_app') AS exists;
  `);
  const catalogExistsRes = await client.query(`
    SELECT EXISTS (
      SELECT 1
      FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = 'food_catalog'
    ) AS exists;
  `);
  let catalogCount = null;
  if (catalogExistsRes.rows[0]?.exists) {
    const countRes = await client.query(`SELECT count(*)::int AS count FROM food_catalog;`);
    catalogCount = countRes.rows[0]?.count ?? 0;
  }

  const discovered = discoverMigrations(migrationsDir);
  const applied = await readAppliedMigrations(client);
  const appliedByVersion = new Map(applied.map((item) => [item.version, item]));

  const pending = [];
  const checksumMismatches = [];

  for (const migration of discovered) {
    const existing = appliedByVersion.get(migration.version);
    if (!existing) {
      pending.push(migration);
      continue;
    }
    if (existing.checksumSha256 !== migration.checksumSha256) {
      checksumMismatches.push(
        `${migration.filename}: esperado ${existing.checksumSha256.slice(0, 12)}, atual ${migration.checksumSha256.slice(0, 12)}`,
      );
    }
  }

  return {
    serverVersion: infoRes.rows[0]?.server_version ?? 'unknown',
    currentUser: infoRes.rows[0]?.current_user ?? 'unknown',
    appRoleExists: Boolean(roleRes.rows[0]?.exists),
    catalogCount,
    applied,
    pending,
    checksumMismatches,
  };
}

/**
 * Applies pending migrations sequentially inside individual transactions guarded by an advisory lock.
 */
export async function applyPendingMigrations(client, migrationsDir = getDefaultMigrationsDir()) {
  await client.query('SELECT pg_advisory_lock($1)', [ADVISORY_LOCK_KEY]);
  try {
    await ensureMigrationsTable(client);
    const status = await getMigrationStatus(client, migrationsDir);
    if (status.checksumMismatches.length > 0) {
      throw new Error(
        `Divergência de checksum em migrações já aplicadas:\n${status.checksumMismatches.join('\n')}`,
      );
    }

    const appliedNow = [];
    for (const migration of status.pending) {
      await client.query('BEGIN');
      try {
        await client.query(stripOuterTransaction(migration.sql));
        await client.query(
          `INSERT INTO schema_migrations (version, filename, checksum_sha256) VALUES ($1, $2, $3)`,
          [migration.version, migration.filename, migration.checksumSha256],
        );
        await client.query('COMMIT');
        appliedNow.push(migration.filename);
      } catch (err) {
        await client.query('ROLLBACK');
        const msg = err instanceof Error ? err.message : String(err);
        throw new Error(`Falha ao aplicar ${migration.filename}: ${msg}`);
      }
    }

    return {
      appliedNow,
      alreadyAppliedCount: status.applied.length,
    };
  } finally {
    await client.query('SELECT pg_advisory_unlock($1)', [ADVISORY_LOCK_KEY]);
  }
}

/**
 * Runs a live, zero-residue RLS isolation test inside a single transaction that ALWAYS rolls back.
 */
export async function verifyRlsIsolation(client) {
  const checks = [];
  const userA = crypto.randomUUID();
  const userB = crypto.randomUUID();

  await client.query('BEGIN');
  try {
    // 1. Seed isolated fixture rows as migration owner
    await client.query(
      `INSERT INTO user_app_states (user_id, schema_version, revision, state)
       VALUES ($1, 1, 1, '{"owner":"A"}'::jsonb),
              ($2, 1, 1, '{"owner":"B"}'::jsonb)`,
      [userA, userB],
    );
    await client.query(
      `INSERT INTO accounts (id, auth_subject)
       VALUES ($1, $2), ($3, $4)`,
      [userA, `rls-sub-a-${userA}`, userB, `rls-sub-b-${userB}`],
    );
    await client.query(
      `INSERT INTO journal_entries (account_id, kind, local_date, payload)
       VALUES ($1, 'note', '2026-01-01', '{"owner":"A"}'::jsonb),
              ($2, 'note', '2026-01-01', '{"owner":"B"}'::jsonb)`,
      [userA, userB],
    );

    // 2. Drop privileges to NOBYPASSRLS runtime role
    await client.query('SET LOCAL ROLE myfitpenpal_app');

    // Check 1: anonymous session sees 0 rows in user_app_states
    const anonStates = await client.query(`SELECT count(*)::int AS count FROM user_app_states`);
    checks.push({
      name: 'anonymous_sees_zero_states',
      passed: anonStates.rows[0]?.count === 0,
      detail: `states=${anonStates.rows[0]?.count}`,
    });

    // Check 2: User A sees only own user_app_states row
    await client.query(`SELECT set_config('app.current_user_id', $1, true)`, [userA]);
    const userAStates = await client.query(`SELECT user_id FROM user_app_states`);
    checks.push({
      name: 'owner_sees_only_own_state',
      passed: userAStates.rows.length === 1 && userAStates.rows[0]?.user_id === userA,
      detail: `rows=${userAStates.rows.length}`,
    });

    // Check 3: User A cannot insert state owned by User B (42501)
    let insertBlocked = false;
    let insertCode = 'none';
    await client.query('SAVEPOINT rls_state_insert_check');
    try {
      await client.query(
        `INSERT INTO user_app_states (user_id, schema_version, revision, state)
         VALUES ($1, 1, 1, '{"intrusion":true}'::jsonb)`,
        [userB],
      );
    } catch (err) {
      const pgCode = typeof err === 'object' && err !== null && 'code' in err ? String(err.code) : 'error';
      insertCode = pgCode;
      insertBlocked = pgCode === '42501';
    } finally {
      await client.query('ROLLBACK TO SAVEPOINT rls_state_insert_check');
    }
    checks.push({
      name: 'cross_user_insert_blocked',
      passed: insertBlocked,
      detail: `pg_code=${insertCode}`,
    });

    // Check 4: User A cannot update User B's state
    const updateRes = await client.query(
      `UPDATE user_app_states SET revision = 99 WHERE user_id = $1`,
      [userB],
    );
    checks.push({
      name: 'cross_user_update_blocked',
      passed: updateRes.rowCount === 0,
      detail: `updated=${updateRes.rowCount}`,
    });

    // Check 5: food_catalog remains readable under myfitpenpal_app
    const catalogRes = await client.query(`SELECT count(*)::int AS count FROM food_catalog`);
    const catalogCount = catalogRes.rows[0]?.count ?? 0;
    checks.push({
      name: 'catalog_readable_by_app_role',
      passed: catalogCount >= 200,
      detail: `rows=${catalogCount}`,
    });

    // Check 6: journal_entries RLS isolation under app.account_id
    const anonJournal = await client.query(`SELECT count(*)::int AS count FROM journal_entries`);
    await client.query(`SELECT set_config('app.account_id', $1, true)`, [userA]);
    const userAJournal = await client.query(`SELECT account_id FROM journal_entries`);
    checks.push({
      name: 'journal_entries_rls_isolated',
      passed:
        anonJournal.rows[0]?.count === 0 &&
        userAJournal.rows.length === 1 &&
        userAJournal.rows[0]?.account_id === userA,
      detail: `anon=${anonJournal.rows[0]?.count}, owner=${userAJournal.rows.length}`,
    });

    return {
      passed: checks.every((check) => check.passed),
      checks,
    };
  } finally {
    await client.query('ROLLBACK');
  }
}
