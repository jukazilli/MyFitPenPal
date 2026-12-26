import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import worker from '../worker/index.mjs';
import { stripOuterTransaction } from '../scripts/db-lib.mjs';

const req = (path, init = {}) => new Request(`https://myfitpenpal.satortenet.com${path}`, init);

function createMockEnv({ verifyPayload, exchangePayload, assetsResponse, KIWIFY_CHECKOUT_URL, __dbRunner } = {}) {
  const revoked = [];
  return {
    revoked,
    ACCOUNT_URL: 'https://account.satortenet.com',
    HUB_URL: 'https://satortenet.com',
    ...(KIWIFY_CHECKOUT_URL ? { KIWIFY_CHECKOUT_URL } : {}),
    ...(__dbRunner ? { __dbRunner } : {}),
    ACCOUNT_SERVICE: {
      async fetch(url, init) {
        const pathname = new URL(url).pathname;
        if (pathname === '/api/v1/internal/sessions/verify') {
          const payload =
            typeof verifyPayload === 'function'
              ? verifyPayload(JSON.parse(init.body))
              : verifyPayload ?? {
                  authenticated: false,
                  user: null,
                  hasActiveEntitlement: false,
                  entitlement: null,
                };
          return Response.json(payload);
        }
        if (pathname === '/api/v1/internal/sessions/exchange') {
          return Response.json(
            exchangePayload ?? {
              sessionToken: 's'.repeat(43),
              expiresIn: 604800,
              user: { id: '11111111-1111-4111-8111-111111111111', email: 'ana@exemplo.com', displayName: 'Ana' },
              hasActiveEntitlement: true,
              entitlement: { status: 'active', provider: 'kiwify' },
            },
          );
        }
        if (pathname === '/api/v1/internal/sessions/revoke') {
          revoked.push(JSON.parse(init.body));
          return Response.json({ ok: true });
        }
        return Response.json({ error: 'not_found' }, { status: 404 });
      },
    },
    ASSETS: {
      async fetch() {
        return (
          assetsResponse ??
          new Response('<html><body>MyFitPenPal App</body></html>', {
            status: 200,
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
          })
        );
      },
    },
  };
}

async function createPgliteRunner() {
  const db = new PGlite();
  await db.exec(stripOuterTransaction(await readFile(new URL('../db/001_foundation.sql', import.meta.url), 'utf8')));
  await db.exec(stripOuterTransaction(await readFile(new URL('../db/002_seed_catalog.sql', import.meta.url), 'utf8')));
  await db.exec(await readFile(new URL('../db/003_satortenet_sync_and_app_role.sql', import.meta.url), 'utf8'));
  await db.exec(await readFile(new URL('../db/005_push_notifications.sql', import.meta.url), 'utf8'));

  const runner = async (userId, fn) => {
    await db.exec('BEGIN');
    try {
      await db.exec('SET LOCAL ROLE myfitpenpal_app');
      if (userId) {
        await db.query(`SELECT set_config('app.current_user_id', $1, true)`, [userId]);
      }
      const result = await fn({
        query: (sql, params = []) => db.query(sql, params),
      });
      await db.exec('COMMIT');
      return result;
    } catch (err) {
      await db.exec('ROLLBACK').catch(() => {});
      throw err;
    }
  };

  return { db, runner };
}

test('health endpoint and public catalog without server credential', async () => {
  const health = await worker.fetch(req('/api/v1/health'), {});
  assert.equal(health.status, 200);
  const body = await health.json();
  assert.equal(body.sync, false);
  assert.equal(body.dbConfigured, false);
  assert.equal(body.authMode, 'local_dev');

  const cat = await worker.fetch(req('/api/v1/catalog'), {});
  assert.equal(cat.status, 200);
  assert.ok((await cat.json()).catalog.length > 190);
});

test('personal records and write access fail closed', async () => {
  assert.equal((await worker.fetch(req('/api/v1/me/journal'), {})).status, 401);
  assert.equal((await worker.fetch(req('/api/v1/me/journal', { method: 'POST' }), {})).status, 405);
  assert.equal((await worker.fetch(req('/api/unknown'), {})).status, 404);
});

test('SSO start sets transient PKCE cookie and redirects to account.satortenet.com', async () => {
  const env = createMockEnv();
  const res = await worker.fetch(req('/api/v1/auth/sso/start'), env);
  assert.equal(res.status, 302);
  const location = res.headers.get('Location');
  assert.ok(location.startsWith('https://account.satortenet.com/entrar?'));
  assert.ok(location.includes('client_id=myfitpenpal'));
  assert.ok(location.includes('code_challenge='));
  const setCookie = res.headers.get('Set-Cookie');
  assert.ok(setCookie.startsWith('__Host-satortenet_mfp_oidc='));
  assert.ok(setCookie.includes('HttpOnly'));
  assert.ok(setCookie.includes('Secure'));
});

test('SSO callback exchanges code via Service Binding and sets host-only session cookie', async () => {
  const env = createMockEnv();
  const startRes = await worker.fetch(req('/api/v1/auth/sso/start'), env);
  const state = new URL(startRes.headers.get('Location')).searchParams.get('state');
  const oidcCookiePair = startRes.headers.get('Set-Cookie').split(';')[0];

  const cbRes = await worker.fetch(
    req(`/api/v1/auth/sso/callback?code=${'c'.repeat(43)}&state=${state}`, {
      headers: { Cookie: oidcCookiePair },
    }),
    env,
  );
  assert.equal(cbRes.status, 302);
  assert.equal(cbRes.headers.get('Location'), 'https://myfitpenpal.satortenet.com/');
  const cookies = cbRes.headers.getSetCookie();
  assert.ok(cookies.some((c) => c.startsWith('__Host-satortenet_session=')));
  assert.ok(cookies.some((c) => c.startsWith('__Host-satortenet_mfp_oidc=;') && c.includes('Max-Age=0')));
});

test('gate blocks unauthenticated users with zero AdSense and paywall blocks users without license', async () => {
  const unauthEnv = createMockEnv();
  const gate = await worker.fetch(req('/'), unauthEnv);
  assert.equal(gate.status, 200);
  assert.equal(gate.headers.get('X-Robots-Tag'), 'noindex, nofollow');
  const gateHtml = await gate.text();
  assert.ok(gateHtml.includes('/api/v1/auth/sso/start'));
  assert.ok(!gateHtml.toLowerCase().includes('adsbygoogle'));
  assert.equal((await worker.fetch(req('/api/v1/catalog'), unauthEnv)).status, 401);
  assert.equal((await worker.fetch(req('/api/v1/me/state'), unauthEnv)).status, 401);
  assert.equal((await worker.fetch(req('/api/v1/me/export'), unauthEnv)).status, 401);
  assert.equal(
    (await worker.fetch(req('/api/v1/me/data', { method: 'DELETE' }), unauthEnv)).status,
    401,
  );

  const noLicenseEnv = createMockEnv({
    KIWIFY_CHECKOUT_URL: 'https://pay.kiwify.com.br/exemplo',
    verifyPayload: {
      authenticated: true,
      user: { id: '11111111-1111-4111-8111-111111111111', email: 'sem-licenca@exemplo.com', displayName: 'Sem Licença' },
      hasActiveEntitlement: false,
      entitlement: null,
    },
  });
  const paywall = await worker.fetch(
    req('/', { headers: { Cookie: `__Host-satortenet_session=${'t'.repeat(43)}` } }),
    noLicenseEnv,
  );
  assert.equal(paywall.status, 200);
  const paywallHtml = await paywall.text();
  assert.ok(paywallHtml.includes('sem-licenca@exemplo.com'));
  assert.ok(paywallHtml.includes('https://pay.kiwify.com.br/exemplo'));
  assert.equal(
    (
      await worker.fetch(
        req('/api/v1/me', { headers: { Cookie: `__Host-satortenet_session=${'t'.repeat(43)}` } }),
        noLicenseEnv,
      )
    ).status,
    403,
  );
});

test('active licensed user accesses app, /api/v1/me and revokes session on logout', async () => {
  const activeEnv = createMockEnv({
    verifyPayload: {
      authenticated: true,
      user: { id: '11111111-1111-4111-8111-111111111111', email: 'comprador@exemplo.com', displayName: 'Comprador' },
      hasActiveEntitlement: true,
      entitlement: { status: 'active', provider: 'kiwify' },
    },
  });
  const cookieHeader = { Cookie: `__Host-satortenet_session=${'t'.repeat(43)}` };

  const appRes = await worker.fetch(req('/', { headers: cookieHeader }), activeEnv);
  assert.equal(appRes.status, 200);
  assert.equal(appRes.headers.get('Cache-Control'), 'private, no-store');
  assert.ok((await appRes.text()).includes('MyFitPenPal App'));

  const meRes = await worker.fetch(req('/api/v1/me', { headers: cookieHeader }), activeEnv);
  assert.equal(meRes.status, 200);
  const meData = await meRes.json();
  assert.equal(meData.user.email, 'comprador@exemplo.com');
  assert.equal(meData.syncEnabled, false);

  const outRes = await worker.fetch(
    req('/api/v1/auth/logout', {
      method: 'POST',
      headers: { ...cookieHeader, Accept: 'application/json', Origin: 'https://myfitpenpal.satortenet.com' },
    }),
    activeEnv,
  );
  assert.equal(outRes.status, 200);
  assert.equal(activeEnv.revoked.length, 1);
  assert.ok(outRes.headers.get('Set-Cookie').includes('Max-Age=0'));
});

test('Onda 1 sync API: GET/PUT state, revisão otimista 409, RLS entre usuários, LGPD export/delete, CSRF e 413', async () => {
  const { db, runner } = await createPgliteRunner();
  const userA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const userB = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const tokenA = 'a'.repeat(43);
  const tokenB = 'b'.repeat(43);
  const sameOrigin = 'https://myfitpenpal.satortenet.com';

  const env = createMockEnv({
    __dbRunner: runner,
    verifyPayload: ({ token }) => {
      if (token === tokenA) {
        return {
          authenticated: true,
          user: { id: userA, email: 'ana@exemplo.com', displayName: 'Ana' },
          hasActiveEntitlement: true,
          entitlement: { status: 'active', provider: 'kiwify' },
        };
      }
      if (token === tokenB) {
        return {
          authenticated: true,
          user: { id: userB, email: 'bruno@exemplo.com', displayName: 'Bruno' },
          hasActiveEntitlement: true,
          entitlement: { status: 'active', provider: 'kiwify' },
        };
      }
      return { authenticated: false, user: null, hasActiveEntitlement: false, entitlement: null };
    },
  });

  try {
    // Health reports sync=true when DB runner is configured
    const health = await (await worker.fetch(req('/api/v1/health'), env)).json();
    assert.equal(health.sync, true);

    // 1. User A initially empty
    const emptyRes = await worker.fetch(
      req('/api/v1/me/state', { headers: { Cookie: `__Host-satortenet_session=${tokenA}` } }),
      env,
    );
    assert.equal(emptyRes.status, 200);
    const emptyBody = await emptyRes.json();
    assert.equal(emptyBody.exists, false);
    assert.equal(emptyBody.revision, 0);

    // 2. CSRF blocks cross-origin PUT
    const csrfRes = await worker.fetch(
      req('/api/v1/me/state', {
        method: 'PUT',
        headers: {
          Cookie: `__Host-satortenet_session=${tokenA}`,
          Origin: 'https://evil.example',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ expectedRevision: 0, state: { notes: [] } }),
      }),
      env,
    );
    assert.equal(csrfRes.status, 403);

    // 3. Payload > 1 MB rejected with 413
    const hugeRes = await worker.fetch(
      req('/api/v1/me/state', {
        method: 'PUT',
        headers: {
          Cookie: `__Host-satortenet_session=${tokenA}`,
          Origin: sameOrigin,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ expectedRevision: 0, state: { notes: [{ id: '1', note: 'x'.repeat(1_050_000) }] } }),
      }),
      env,
    );
    assert.equal(hugeRes.status, 413);

    // 4. First PUT inserts revision 1 and strips unknown keys
    const put1 = await worker.fetch(
      req('/api/v1/me/state', {
        method: 'PUT',
        headers: {
          Cookie: `__Host-satortenet_session=${tokenA}`,
          Origin: sameOrigin,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          expectedRevision: 0,
          state: { notes: [{ id: 'n1', note: 'Nota Ana' }], extraForbiddenKey: 'drop-me' },
        }),
      }),
      env,
    );
    assert.equal(put1.status, 200);
    const put1Body = await put1.json();
    assert.equal(put1Body.revision, 1);

    // 5. Read back User A state
    const getA = await (
      await worker.fetch(req('/api/v1/me/state', { headers: { Cookie: `__Host-satortenet_session=${tokenA}` } }), env)
    ).json();
    assert.equal(getA.exists, true);
    assert.equal(getA.revision, 1);
    assert.equal(getA.state.notes[0].note, 'Nota Ana');
    assert.equal('extraForbiddenKey' in getA.state, false);

    // 6. User B cannot see User A's state (real RLS)
    const getB = await (
      await worker.fetch(req('/api/v1/me/state', { headers: { Cookie: `__Host-satortenet_session=${tokenB}` } }), env)
    ).json();
    assert.equal(getB.exists, false);

    // User B writes own state
    const putB = await worker.fetch(
      req('/api/v1/me/state', {
        method: 'PUT',
        headers: {
          Cookie: `__Host-satortenet_session=${tokenB}`,
          Origin: sameOrigin,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          expectedRevision: 0,
          state: { notes: [{ id: 'nb1', note: 'Nota Bruno' }] },
        }),
      }),
      env,
    );
    assert.equal(putB.status, 200);

    // 7. Optimistic concurrency: stale revision returns 409
    const stale = await worker.fetch(
      req('/api/v1/me/state', {
        method: 'PUT',
        headers: {
          Cookie: `__Host-satortenet_session=${tokenA}`,
          Origin: sameOrigin,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          expectedRevision: 0,
          state: { notes: [{ id: 'n2', note: 'Conflito' }] },
        }),
      }),
      env,
    );
    assert.equal(stale.status, 409);
    const staleBody = await stale.json();
    assert.equal(staleBody.serverRevision, 1);

    // 8. Valid update bumps revision to 2
    const put2 = await worker.fetch(
      req('/api/v1/me/state', {
        method: 'PUT',
        headers: {
          Cookie: `__Host-satortenet_session=${tokenA}`,
          Origin: sameOrigin,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          expectedRevision: 1,
          state: { notes: [{ id: 'n1', note: 'Nota Ana atualizada' }] },
        }),
      }),
      env,
    );
    assert.equal(put2.status, 200);
    assert.equal((await put2.json()).revision, 2);

    // 9. Force update works regardless of expectedRevision
    const forceRes = await worker.fetch(
      req('/api/v1/me/state', {
        method: 'PUT',
        headers: {
          Cookie: `__Host-satortenet_session=${tokenA}`,
          Origin: sameOrigin,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          expectedRevision: 0,
          force: true,
          state: { notes: [{ id: 'n1', note: 'Nota Ana forcada' }] },
        }),
      }),
      env,
    );
    assert.equal(forceRes.status, 200);
    assert.equal((await forceRes.json()).revision, 3);

    // 10. LGPD export returns downloadable JSON with private, no-store
    const expRes = await worker.fetch(
      req('/api/v1/me/export', { headers: { Cookie: `__Host-satortenet_session=${tokenA}` } }),
      env,
    );
    assert.equal(expRes.status, 200);
    assert.equal(expRes.headers.get('Cache-Control'), 'private, no-store');
    assert.ok(expRes.headers.get('Content-Disposition').includes('attachment;'));
    const expBody = await expRes.json();
    assert.equal(expBody.account.email, 'ana@exemplo.com');
    assert.equal(expBody.revision, 3);
    assert.equal(expBody.data.notes[0].note, 'Nota Ana forcada');

    // 11. LGPD delete requires confirm === 'EXCLUIR'
    const badDel = await worker.fetch(
      req('/api/v1/me/data', {
        method: 'DELETE',
        headers: {
          Cookie: `__Host-satortenet_session=${tokenA}`,
          Origin: sameOrigin,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ confirm: 'nao' }),
      }),
      env,
    );
    assert.equal(badDel.status, 400);

    const delA = await worker.fetch(
      req('/api/v1/me/data', {
        method: 'DELETE',
        headers: {
          Cookie: `__Host-satortenet_session=${tokenA}`,
          Origin: sameOrigin,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ confirm: 'EXCLUIR' }),
      }),
      env,
    );
    assert.equal(delA.status, 200);

    // User A is now deleted; User B remains completely intact
    const getAAfter = await (
      await worker.fetch(req('/api/v1/me/state', { headers: { Cookie: `__Host-satortenet_session=${tokenA}` } }), env)
    ).json();
    assert.equal(getAAfter.exists, false);

    const getBAfter = await (
      await worker.fetch(req('/api/v1/me/state', { headers: { Cookie: `__Host-satortenet_session=${tokenB}` } }), env)
    ).json();
    assert.equal(getBAfter.exists, true);
    assert.equal(getBAfter.state.notes[0].note, 'Nota Bruno');

    // Catalog read through myfitpenpal_app returns 200 rows from Neon/PGlite
    const catRes = await worker.fetch(
      req('/api/v1/catalog', { headers: { Cookie: `__Host-satortenet_session=${tokenB}` } }),
      env,
    );
    assert.equal(catRes.status, 200);
    const catData = await catRes.json();
    assert.equal(catData.source, 'neon');
    assert.equal(catData.catalog.length, 200);
  } finally {
    await db.close();
  }
});

test('rotas /exercises-media/* e /api/v1/me/push/* com auth, CSRF, R2 e limpeza LGPD', async () => {
  const { db, runner } = await createPgliteRunner();
  const userId = '11111111-1111-4111-8111-111111111111';
  const token = 'u'.repeat(43);
  const sameOrigin = 'https://myfitpenpal.satortenet.com';
  const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']);
  const rawPub = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey));
  const jwkPriv = await crypto.subtle.exportKey('jwk', kp.privateKey);
  const b64u = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const subKp = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const subPub = b64u(new Uint8Array(await crypto.subtle.exportKey('raw', subKp.publicKey)));
  const subAuth = b64u(crypto.getRandomValues(new Uint8Array(16)));

  const env = {
    ...createMockEnv({
      __dbRunner: runner,
      verifyPayload: {
        authenticated: true,
        user: { id: userId, email: 'ana@exemplo.com', displayName: 'Ana' },
        hasActiveEntitlement: true,
        entitlement: { status: 'active' },
      },
    }),
    VAPID_PUBLIC_KEY: b64u(rawPub),
    VAPID_PRIVATE_KEY: jwkPriv.d,
    __pushFetch: async () => new Response(null, { status: 201 }),
    MEDIA_BUCKET: {
      async get(key) {
        if (key === 'myfitpenpal/exercises/chair.webp') {
          return { body: new Uint8Array([82, 73, 70, 70]), httpMetadata: { contentType: 'image/webp' } };
        }
        return null;
      },
    },
  };

  try {
    const authHeaders = { Cookie: `__Host-satortenet_session=${token}` };

    // Media serving
    const mediaOk = await worker.fetch(req('/exercises-media/chair.webp', { headers: authHeaders }), env);
    assert.equal(mediaOk.status, 200);
    assert.equal(mediaOk.headers.get('Content-Type'), 'image/webp');
    assert.equal((await worker.fetch(req('/exercises-media/inexistente.webp', { headers: authHeaders }), env)).status, 404);
    assert.equal((await worker.fetch(req('/exercises-media/..bad.webp', { headers: authHeaders }), env)).status, 404);

    // Push status
    const st1 = await (await worker.fetch(req('/api/v1/me/push/status', { headers: authHeaders }), env)).json();
    assert.equal(st1.configured, true);
    assert.equal(st1.subscriptions.length, 0);

    // Subscribe + CSRF enforcement
    const badCsrf = await worker.fetch(
      req('/api/v1/me/push/subscriptions', {
        method: 'POST',
        headers: { ...authHeaders, Origin: 'https://evil.example', 'Content-Type': 'application/json' },
        body: JSON.stringify({ endpoint: 'https://fcm.googleapis.com/fcm/send/x', keys: { p256dh: subPub, auth: subAuth } }),
      }),
      env,
    );
    assert.equal(badCsrf.status, 403);

    const subRes = await worker.fetch(
      req('/api/v1/me/push/subscriptions', {
        method: 'POST',
        headers: { ...authHeaders, Origin: sameOrigin, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          endpoint: 'https://fcm.googleapis.com/fcm/send/device-test-1',
          keys: { p256dh: subPub, auth: subAuth },
          timezone: 'America/Sao_Paulo',
        }),
      }),
      env,
    );
    assert.equal(subRes.status, 201);
    const subBody = await subRes.json();
    assert.ok(subBody.subscription.id);

    // Test push
    const testRes = await worker.fetch(
      req('/api/v1/me/push/test', {
        method: 'POST',
        headers: { ...authHeaders, Origin: sameOrigin, 'Content-Type': 'application/json' },
        body: '{}',
      }),
      env,
    );
    assert.equal(testRes.status, 200);
    assert.equal((await testRes.json()).sent, 1);

    // LGPD full delete removes push subscriptions too
    const wipeRes = await worker.fetch(
      req('/api/v1/me/data', {
        method: 'DELETE',
        headers: { ...authHeaders, Origin: sameOrigin, 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirm: 'EXCLUIR' }),
      }),
      env,
    );
    assert.equal(wipeRes.status, 200);
    const stAfter = await (await worker.fetch(req('/api/v1/me/push/status', { headers: authHeaders }), env)).json();
    assert.equal(stAfter.subscriptions.length, 0);
  } finally {
    await db.close();
  }
});
