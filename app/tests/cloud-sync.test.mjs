import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hasMeaningfulLocalData, sanitizePersistedState } from '../src/model.mjs';
import {
  SYNC_DIRTY_KEY,
  SYNC_OWNER_KEY,
  SYNC_REV_KEY,
  createCloudSync,
} from '../src/cloud-sync.mjs';

function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('sanitizePersistedState e hasMeaningfulLocalData', () => {
  const clean = sanitizePersistedState({
    notes: [{ id: '1', note: 'oi' }],
    preferences: { applicationsEnabled: false },
    unknownField: 'should-be-dropped',
    workoutDraft: { invalid: true },
  });
  assert.equal('unknownField' in clean, false);
  assert.equal(clean.workoutDraft, null);
  assert.deepEqual(clean.notes, [{ id: '1', note: 'oi' }]);
  assert.deepEqual(clean.dose, []);

  assert.equal(hasMeaningfulLocalData({ preferences: { applicationsEnabled: true } }), false);
  assert.equal(hasMeaningfulLocalData({}), false);
  assert.equal(hasMeaningfulLocalData({ notes: [{ id: '1' }] }), true);
  assert.equal(hasMeaningfulLocalData({ preferences: { applicationsEnabled: false } }), true);
  assert.equal(hasMeaningfulLocalData({ workoutDraft: { series: [], exercises: [] } }), true);
});

test('createCloudSync: modo local quando /api/v1/me retorna 401', async () => {
  const storage = memoryStorage();
  const sync = createCloudSync({
    storage,
    fetchImpl: async () => new Response('{}', { status: 401 }),
    getState: () => ({}),
    applyState: () => assert.fail('não deveria hidratar em 401'),
    clearLocalState: () => assert.fail('não deveria limpar em 401'),
  });
  const snap = await sync.init();
  assert.equal(snap.authenticated, false);
  assert.equal(snap.state, 'local');
});

test('createCloudSync: hidrata dados da nuvem e limpa local se dono anterior for diferente', async () => {
  const storage = memoryStorage({
    [SYNC_OWNER_KEY]: 'old-user-id',
    [SYNC_REV_KEY]: '9',
    [SYNC_DIRTY_KEY]: '1',
  });
  let cleared = 0;
  let applied = null;

  const sync = createCloudSync({
    storage,
    fetchImpl: async (url) => {
      if (url === '/api/v1/me') {
        return Response.json({
          user: { id: 'new-user-id', email: 'novo@exemplo.com' },
          syncEnabled: true,
        });
      }
      if (url === '/api/v1/me/state') {
        return Response.json({
          exists: true,
          revision: 3,
          updatedAt: '2026-12-26T12:00:00Z',
          state: { notes: [{ id: 'n1', note: 'da nuvem' }] },
        });
      }
      throw new Error(`unexpected ${url}`);
    },
    getState: () => ({}),
    applyState: (data) => {
      applied = data;
    },
    clearLocalState: () => {
      cleared += 1;
    },
  });

  const snap = await sync.init();
  assert.equal(cleared, 1);
  assert.equal(snap.state, 'synced');
  assert.equal(snap.revision, 3);
  assert.equal(applied.notes[0].note, 'da nuvem');
  assert.equal(storage.getItem(SYNC_OWNER_KEY), 'new-user-id');
  assert.equal(storage.getItem(SYNC_REV_KEY), '3');
  assert.equal(storage.getItem(SYNC_DIRTY_KEY), null);
});

test('createCloudSync: detecta migração opt-in e permite enviar ou descartar', async () => {
  const storage = memoryStorage();
  let state = { notes: [{ id: 'local-1', note: 'legado' }] };
  let sentPayload = null;

  const sync = createCloudSync({
    storage,
    fetchImpl: async (url, init = {}) => {
      if (url === '/api/v1/me') {
        return Response.json({
          user: { id: 'u-1', email: 'ana@exemplo.com' },
          syncEnabled: true,
        });
      }
      if (url === '/api/v1/me/state' && (!init.method || init.method === 'GET')) {
        return Response.json({ exists: false, revision: 0, state: null });
      }
      if (url === '/api/v1/me/state' && init.method === 'PUT') {
        sentPayload = JSON.parse(init.body);
        return Response.json({ ok: true, revision: 1, updatedAt: '2026-12-26T13:00:00Z' });
      }
      throw new Error(`unexpected ${url}`);
    },
    getState: () => state,
    applyState: (d) => {
      state = d;
    },
    clearLocalState: () => {
      state = {};
    },
  });

  const snap = await sync.init();
  assert.equal(snap.state, 'migration_pending');
  assert.equal(sentPayload, null, 'não pode enviar automaticamente sem consentimento');

  const res = await sync.migrateLocalToCloud();
  assert.equal(res.ok, true);
  assert.equal(sentPayload.expectedRevision, 0);
  assert.equal(sentPayload.state.notes[0].note, 'legado');
  assert.equal(sync.getSnapshot().state, 'synced');
  assert.equal(sync.getSnapshot().revision, 1);
});

test('createCloudSync: conflito 409 e logout com limpeza local', async () => {
  const storage = memoryStorage({
    [SYNC_OWNER_KEY]: 'u-1',
    [SYNC_REV_KEY]: '1',
  });
  let state = { notes: [{ id: 'local', note: 'versao local' }] };
  let logoutCalled = false;
  let cleared = 0;

  const sync = createCloudSync({
    storage,
    fetchImpl: async (url, init = {}) => {
      if (url === '/api/v1/me') {
        return Response.json({ user: { id: 'u-1', email: 'ana@exemplo.com' }, syncEnabled: true });
      }
      if (url === '/api/v1/me/state' && (!init.method || init.method === 'GET')) {
        return Response.json({
          exists: true,
          revision: 2,
          updatedAt: '2026-12-26T14:00:00Z',
          state: { notes: [{ id: 'remote', note: 'versao nuvem' }] },
        });
      }
      if (url === '/api/v1/me/state' && init.method === 'PUT') {
        const body = JSON.parse(init.body);
        if (!body.force) {
          return Response.json({ error: 'revision_conflict', serverRevision: 2 }, { status: 409 });
        }
        return Response.json({ ok: true, revision: 3, updatedAt: '2026-12-26T14:05:00Z' });
      }
      if (url === '/api/v1/auth/logout') {
        logoutCalled = true;
        return Response.json({ ok: true });
      }
      throw new Error(`unexpected ${url}`);
    },
    getState: () => state,
    applyState: (d) => {
      state = d;
    },
    clearLocalState: () => {
      cleared += 1;
      state = {};
    },
  });

  await sync.init();
  state = { notes: [{ id: 'local', note: 'edicao local' }] };
  const putRes = await sync.syncNow();
  assert.equal(putRes.conflict, true);
  assert.equal(sync.getSnapshot().state, 'conflict');

  sync.acceptCloudVersion();
  assert.equal(state.notes[0].note, 'versao nuvem');
  assert.equal(sync.getSnapshot().state, 'synced');

  await sync.logout();
  assert.equal(logoutCalled, true);
  assert.equal(cleared, 1);
  assert.equal(storage.getItem(SYNC_OWNER_KEY), null);
  assert.equal(storage.getItem(SYNC_REV_KEY), null);
});
