import {test} from 'node:test';import assert from 'node:assert/strict';import {PGlite} from '@electric-sql/pglite';import {readFile} from 'node:fs/promises';
test('migração PostgreSQL, RLS e idempotência de pagamentos',async()=>{const db=new PGlite();try{
await db.exec(await readFile(new URL('../db/001_foundation.sql',import.meta.url),'utf8'));
const seed=await readFile(new URL('../db/002_seed_catalog.sql',import.meta.url),'utf8');await db.exec(seed);await db.exec(seed);assert.equal((await db.query('SELECT * FROM food_catalog')).rows.length,200);
await db.exec("CREATE ROLE app_test NOLOGIN; GRANT SELECT,INSERT,UPDATE,DELETE ON journal_entries TO app_test");
await db.exec("INSERT INTO accounts(id,auth_subject) VALUES ('11111111-1111-4111-8111-111111111111','a-test'),('22222222-2222-4222-8222-222222222222','b-test')");
await db.exec("INSERT INTO journal_entries(account_id,kind,local_date,payload) VALUES ('11111111-1111-4111-8111-111111111111','note','2026-01-01','{\"test\":true}'),('22222222-2222-4222-8222-222222222222','note','2026-01-01','{\"test\":true}')");
await db.exec("SET ROLE app_test");
assert.equal((await db.query('SELECT * FROM journal_entries')).rows.length,0);
await db.exec("SET app.account_id = '11111111-1111-4111-8111-111111111111'");
assert.equal((await db.query('SELECT * FROM journal_entries')).rows.length,1);
await assert.rejects(db.exec("INSERT INTO journal_entries(account_id,kind,local_date,payload) VALUES ('22222222-2222-4222-8222-222222222222','note','2026-01-01','{}')"));
await db.exec("RESET ROLE; RESET app.account_id");
await db.exec("INSERT INTO payment_events(provider,event_id,event_type) VALUES('test','id1','approved') ON CONFLICT DO NOTHING;INSERT INTO payment_events(provider,event_id,event_type) VALUES('test','id1','approved') ON CONFLICT DO NOTHING");
assert.equal((await db.query('SELECT * FROM payment_events')).rows.length,1)
}finally{await db.close()}});
