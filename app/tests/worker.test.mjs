import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/index.mjs';

const req = (path, init = {}) => new Request(`https://myfitpenpal.satortenet.com${path}`, init);

function createMockEnv({ verifyPayload, exchangePayload, assetsResponse, KIWIFY_CHECKOUT_URL } = {}) {
  const revoked = [];
  return {
    revoked,
    ACCOUNT_URL: 'https://account.satortenet.com',
    HUB_URL: 'https://satortenet.com',
    ...(KIWIFY_CHECKOUT_URL ? { KIWIFY_CHECKOUT_URL } : {}),
    ACCOUNT_SERVICE: {
      async fetch(url, init) {
        const pathname = new URL(url).pathname;
        if (pathname === '/api/v1/internal/sessions/verify') {
          return Response.json(
            verifyPayload ?? {
              authenticated: false,
              user: null,
              hasActiveEntitlement: false,
              entitlement: null,
            },
          );
        }
        if (pathname === '/api/v1/internal/sessions/exchange') {
          return Response.json(
            exchangePayload ?? {
              sessionToken: 's'.repeat(43),
              expiresIn: 604800,
              user: { id: 'u-1', email: 'ana@exemplo.com', displayName: 'Ana' },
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

test('health endpoint and public catalog without server credential', async () => {
  const health = await worker.fetch(req('/api/v1/health'), {});
  assert.equal(health.status, 200);
  const body = await health.json();
  assert.equal(body.sync, false);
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

  const noLicenseEnv = createMockEnv({
    KIWIFY_CHECKOUT_URL: 'https://pay.kiwify.com.br/exemplo',
    verifyPayload: {
      authenticated: true,
      user: { id: 'u-1', email: 'sem-licenca@exemplo.com', displayName: 'Sem Licença' },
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
      user: { id: 'u-1', email: 'comprador@exemplo.com', displayName: 'Comprador' },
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

  const outRes = await worker.fetch(
    req('/api/v1/auth/logout', {
      method: 'POST',
      headers: { ...cookieHeader, Accept: 'application/json' },
    }),
    activeEnv,
  );
  assert.equal(outRes.status, 200);
  assert.equal(activeEnv.revoked.length, 1);
  assert.ok(outRes.headers.get('Set-Cookie').includes('Max-Age=0'));
});
