import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';
import {
  deriveDirectDatabaseUrl,
  maskDatabaseUrl,
  normalizePgConnectionString,
  parseEnvFlag,
  resolveDatabaseConfig,
  resolveEnvFilename,
  stripOuterTransaction,
} from '../scripts/db-lib.mjs';

test('migração PostgreSQL, RLS e idempotência de pagamentos', async () => {
  const db = new PGlite();
  try {
    await db.exec(await readFile(new URL('../db/001_foundation.sql', import.meta.url), 'utf8'));
    const seed = await readFile(new URL('../db/002_seed_catalog.sql', import.meta.url), 'utf8');
    const mig004 = await readFile(new URL('../db/004_catalog_tbca_glp1.sql', import.meta.url), 'utf8');
    await db.exec(seed);
    await db.exec(seed);
    await db.exec(mig004);
    await db.exec(mig004);
    assert.equal((await db.query('SELECT * FROM food_catalog')).rows.length, 203);
    await db.exec('CREATE ROLE app_test NOLOGIN; GRANT SELECT,INSERT,UPDATE,DELETE ON journal_entries TO app_test');
    await db.exec(
      "INSERT INTO accounts(id,auth_subject) VALUES ('11111111-1111-4111-8111-111111111111','a-test'),('22222222-2222-4222-8222-222222222222','b-test')",
    );
    await db.exec(
      "INSERT INTO journal_entries(account_id,kind,local_date,payload) VALUES ('11111111-1111-4111-8111-111111111111','note','2026-01-01','{\"test\":true}'),('22222222-2222-4222-8222-222222222222','note','2026-01-01','{\"test\":true}')",
    );
    await db.exec('SET ROLE app_test');
    assert.equal((await db.query('SELECT * FROM journal_entries')).rows.length, 0);
    await db.exec("SET app.account_id = '11111111-1111-4111-8111-111111111111'");
    assert.equal((await db.query('SELECT * FROM journal_entries')).rows.length, 1);
    await assert.rejects(
      db.exec(
        "INSERT INTO journal_entries(account_id,kind,local_date,payload) VALUES ('22222222-2222-4222-8222-222222222222','note','2026-01-01','{}')",
      ),
    );
    await db.exec('RESET ROLE; RESET app.account_id');
    await db.exec(
      "INSERT INTO payment_events(provider,event_id,event_type) VALUES('test','id1','approved') ON CONFLICT DO NOTHING;INSERT INTO payment_events(provider,event_id,event_type) VALUES('test','id1','approved') ON CONFLICT DO NOTHING",
    );
    assert.equal((await db.query('SELECT * FROM payment_events')).rows.length, 1);
  } finally {
    await db.close();
  }
});

test('migration 003: user_app_states RLS, role myfitpenpal_app, updated_at e idempotência', async () => {
  const db = new PGlite();
  const userA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const userB = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  try {
    await db.exec(
      stripOuterTransaction(await readFile(new URL('../db/001_foundation.sql', import.meta.url), 'utf8')),
    );
    await db.exec(
      stripOuterTransaction(await readFile(new URL('../db/002_seed_catalog.sql', import.meta.url), 'utf8')),
    );
    await db.exec(
      stripOuterTransaction(await readFile(new URL('../db/004_catalog_tbca_glp1.sql', import.meta.url), 'utf8')),
    );
    const mig003 = await readFile(
      new URL('../db/003_satortenet_sync_and_app_role.sql', import.meta.url),
      'utf8',
    );
    // Executa duas vezes para garantir idempotência
    await db.exec(mig003);
    await db.exec(mig003);

    await db.query(
      `INSERT INTO user_app_states (user_id, schema_version, revision, state)
       VALUES ($1, 1, 1, '{"owner":"A"}'::jsonb),
              ($2, 1, 1, '{"owner":"B"}'::jsonb)`,
      [userA, userB],
    );

    const beforeUpdate = await db.query(
      `SELECT updated_at FROM user_app_states WHERE user_id = $1`,
      [userA],
    );
    await db.query(
      `UPDATE user_app_states SET updated_at = '2020-01-01T00:00:00Z'::timestamptz WHERE user_id = $1`,
      [userA],
    );
    const afterBackdate = await db.query(
      `SELECT updated_at FROM user_app_states WHERE user_id = $1`,
      [userA],
    );
    assert.ok(
      new Date(afterBackdate.rows[0].updated_at).getTime() >
        new Date('2025-01-01T00:00:00Z').getTime(),
      'trigger set_updated_at deve sobrescrever updated_at no UPDATE',
    );
    assert.ok(beforeUpdate.rows[0].updated_at);

    await db.exec('SET ROLE myfitpenpal_app');

    // Anônimo não vê nenhum estado
    assert.equal((await db.query('SELECT * FROM user_app_states')).rows.length, 0);

    // Catálogo TACO/TBCA permanece legível pela role de runtime
    assert.equal((await db.query('SELECT count(*)::int AS c FROM food_catalog')).rows[0].c, 203);

    // User A vê somente seu próprio estado
    await db.exec(`SET app.current_user_id = '${userA}'`);
    const ownRows = await db.query('SELECT user_id FROM user_app_states');
    assert.equal(ownRows.rows.length, 1);
    assert.equal(ownRows.rows[0].user_id, userA);

    // Insert em nome de User B bloqueado por RLS
    await assert.rejects(
      db.query(
        `INSERT INTO user_app_states (user_id, schema_version, revision, state)
         VALUES ($1, 1, 1, '{"bad":true}'::jsonb)`,
        [userB],
      ),
    );

    // Update/Delete no registro de User B não afeta nenhuma linha
    const upd = await db.query(
      `UPDATE user_app_states SET revision = 99 WHERE user_id = $1`,
      [userB],
    );
    assert.equal(upd.affectedRows, 0);
    const del = await db.query(`DELETE FROM user_app_states WHERE user_id = $1`, [userB]);
    assert.equal(del.affectedRows, 0);

    // User A consegue atualizar o próprio registro
    const ownUpd = await db.query(
      `UPDATE user_app_states SET revision = 2 WHERE user_id = $1`,
      [userA],
    );
    assert.equal(ownUpd.affectedRows, 1);

    await db.exec('RESET ROLE; RESET app.current_user_id');
  } finally {
    await db.close();
  }
});

test('db-lib helpers: normalização Neon, masking, flags e stripOuterTransaction', async () => {
  const pooled =
    'postgresql://my_owner:s3cr3tP4ss@ep-abc-123-pooler.sa-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require';
  assert.equal(
    normalizePgConnectionString(pooled),
    'postgresql://my_owner:s3cr3tP4ss@ep-abc-123-pooler.sa-east-1.aws.neon.tech/neondb?sslmode=verify-full',
  );
  assert.equal(
    normalizePgConnectionString('postgres://u:p@host.example/db'),
    'postgres://u:p@host.example/db?sslmode=verify-full',
  );
  assert.throws(() => normalizePgConnectionString('http://host.example/db'));

  assert.equal(
    deriveDirectDatabaseUrl(pooled),
    'postgresql://my_owner:s3cr3tP4ss@ep-abc-123.sa-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require',
  );

  const masked = maskDatabaseUrl(pooled);
  assert.ok(!masked.includes('s3cr3tP4ss'));
  assert.ok(masked.includes('***'));
  assert.equal(maskDatabaseUrl('not-a-url'), '[invalid-database-url]');

  assert.equal(parseEnvFlag([]), 'dev');
  assert.equal(parseEnvFlag(['--env=prod']), 'production');
  assert.equal(parseEnvFlag(['--env=production']), 'production');
  assert.equal(parseEnvFlag(['--env=test']), 'test');
  assert.equal(parseEnvFlag(['--env=staging']), 'dev');
  assert.throws(() => parseEnvFlag(['--env=unknown']));

  assert.equal(resolveEnvFilename('dev'), '.env');
  assert.equal(resolveEnvFilename('test'), '.env.test');
  assert.equal(resolveEnvFilename('production'), '.env.production');

  assert.throws(() => resolveDatabaseConfig({}, '.env.production'), /\.env\.production/);
  const cfg = resolveDatabaseConfig({ DATABASE_URL: pooled }, '.env.production');
  assert.equal(cfg.pooledUrl, pooled);
  assert.ok(!cfg.directUrl.includes('-pooler'));

  const sql001 = await readFile(new URL('../db/001_foundation.sql', import.meta.url), 'utf8');
  const stripped001 = stripOuterTransaction(sql001);
  assert.ok(!/^\s*BEGIN\s*;/im.test(stripped001));
  assert.ok(!/COMMIT\s*;\s*$/im.test(stripped001));
  assert.ok(stripped001.includes('CREATE TABLE IF NOT EXISTS food_catalog'));

  const sql003 = await readFile(
    new URL('../db/003_satortenet_sync_and_app_role.sql', import.meta.url),
    'utf8',
  );
  // 003 não tem BEGIN/COMMIT externos — não deve ser alterada (exceto CRLF->LF)
  assert.equal(stripOuterTransaction(sql003), sql003.replace(/\r\n/g, '\n'));
});

test('migration 005: push_subscriptions e push_deliveries com RLS estrito e idempotência', async () => {
  const db = new PGlite();
  const userA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const userB = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  try {
    await db.exec(stripOuterTransaction(await readFile(new URL('../db/001_foundation.sql', import.meta.url), 'utf8')));
    await db.exec(await readFile(new URL('../db/003_satortenet_sync_and_app_role.sql', import.meta.url), 'utf8'));
    const mig005 = await readFile(new URL('../db/005_push_notifications.sql', import.meta.url), 'utf8');
    await db.exec(mig005);
    await db.exec(mig005);

    await db.query(
      `INSERT INTO push_subscriptions (user_id, endpoint, p256dh, auth_secret)
       VALUES ($1, 'https://fcm.googleapis.com/fcm/send/deviceA', $3, 'authSecretA1'),
              ($2, 'https://fcm.googleapis.com/fcm/send/deviceB', $3, 'authSecretB1')`,
      [userA, userB, 'B'.repeat(65)],
    );
    await db.query(
      `INSERT INTO push_deliveries (user_id, dedupe_key, kind)
       VALUES ($1, 'reminder|1|2026-12-26|12:00', 'reminder'),
              ($2, 'reminder|2|2026-12-26|12:00', 'reminder')`,
      [userA, userB],
    );

    await db.exec('SET ROLE myfitpenpal_app');
    assert.equal((await db.query('SELECT * FROM push_subscriptions')).rows.length, 0);
    assert.equal((await db.query('SELECT * FROM push_deliveries')).rows.length, 0);

    await db.exec(`SET app.current_user_id = '${userA}'`);
    assert.equal((await db.query('SELECT * FROM push_subscriptions')).rows.length, 1);
    assert.equal((await db.query('SELECT * FROM push_deliveries')).rows.length, 1);
    await assert.rejects(
      db.query(
        `INSERT INTO push_subscriptions (user_id, endpoint, p256dh, auth_secret)
         VALUES ($1, 'https://fcm.googleapis.com/fcm/send/spoof', $2, 'authSecretBad')`,
        [userB, 'B'.repeat(65)],
      ),
    );
  } finally {
    await db.close();
  }
});
