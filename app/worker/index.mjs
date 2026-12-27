import { foodCatalog } from '../src/diet-food-catalog.mjs';
import { sanitizePersistedState } from '../src/model.mjs';
import { hasDatabase, withCatalogRead, withUserTransaction } from './db.mjs';
import { runPushScheduler } from './push-scheduler.mjs';
import { isVapidConfigured, sendWebPushNotification } from './web-push.mjs';

const EXERCISE_SLUG_RE = /^[a-z0-9-]+$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const PRODUCT_ID = 'myfitpenpal';
const SESSION_COOKIE = '__Host-satortenet_session';
const OIDC_COOKIE = '__Host-satortenet_mfp_oidc';
const DEFAULT_ACCOUNT_URL = 'https://account.satortenet.com';
const DEFAULT_HUB_URL = 'https://satortenet.com';
const DEFAULT_SESSION_TTL = 60 * 60 * 24 * 7;
const MAX_STATE_BYTES = 1_048_576; // 1 MB
const MAX_CONTROL_BYTES = 8_192;

const BASE_SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'",
};

const json = (body, status = 200, extraHeaders = {}) =>
  Response.json(body, {
    status,
    headers: {
      ...BASE_SECURITY_HEADERS,
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });

const htmlResponse = (html, status = 200, extraHeaders = {}) =>
  new Response(html, {
    status,
    headers: {
      ...BASE_SECURITY_HEADERS,
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'private, no-store',
      ...extraHeaders,
    },
  });

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function readCookie(request, name) {
  const header = request.headers.get('Cookie');
  if (!header) return null;
  const prefix = `${name}=`;
  for (const part of header.split(';')) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return trimmed.slice(prefix.length);
    }
  }
  return null;
}

function toBase64Url(bytes) {
  let binary = '';
  for (const b of bytes) {
    binary += String.fromCharCode(b);
  }
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

function generateToken(byteLength = 32) {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return toBase64Url(bytes);
}

async function sha256Base64Url(value) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return toBase64Url(new Uint8Array(digest));
}

function constantTimeEqual(a, b) {
  const enc = new TextEncoder();
  const ba = enc.encode(a);
  const bb = enc.encode(b);
  if (ba.byteLength !== bb.byteLength) return false;
  let diff = 0;
  for (let i = 0; i < ba.byteLength; i += 1) {
    diff |= (ba[i] ?? 0) ^ (bb[i] ?? 0);
  }
  return diff === 0;
}

function isPublicStaticAsset(pathname) {
  return (
    pathname.startsWith('/icons/') ||
    pathname === '/favicon.ico' ||
    pathname === '/favicon.svg' ||
    pathname === '/manifest.webmanifest'
  );
}

function getSafeCheckoutUrl(env) {
  const raw = typeof env.KIWIFY_CHECKOUT_URL === 'string' ? env.KIWIFY_CHECKOUT_URL.trim() : '';
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function assertSameOrigin(request, requestUrl) {
  const origin = request.headers.get('Origin');
  if (origin !== null) {
    return origin === requestUrl.origin ? null : json({ error: 'invalid_origin' }, 403);
  }
  const secFetchSite = request.headers.get('Sec-Fetch-Site');
  if (secFetchSite !== null && secFetchSite !== 'same-origin' && secFetchSite !== 'none') {
    return json({ error: 'invalid_origin' }, 403);
  }
  return null;
}

async function readJsonWithLimit(request, maxBytes) {
  const contentType = request.headers.get('Content-Type') || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return { error: json({ error: 'unsupported_media_type' }, 415) };
  }
  const contentLengthHeader = request.headers.get('Content-Length');
  if (contentLengthHeader) {
    const declared = Number(contentLengthHeader);
    if (Number.isFinite(declared) && declared > maxBytes) {
      return { error: json({ error: 'payload_too_large' }, 413) };
    }
  }
  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > maxBytes) {
    return { error: json({ error: 'payload_too_large' }, 413) };
  }
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return { error: json({ error: 'invalid_json' }, 400) };
    }
    return { data };
  } catch {
    return { error: json({ error: 'invalid_json' }, 400) };
  }
}

function renderGatePage({ accountUrl, hubUrl, checkoutUrl, errorMessage }) {
  const checkoutHtml = checkoutUrl
    ? `<a class="btn btn-secondary" href="${escapeHtml(checkoutUrl)}" rel="noopener noreferrer">Adquirir acesso na Kiwify</a>`
    : `<p class="note">Se você já adquiriu seu acesso, entre com o e-mail da compra.</p>`;
  const errorHtml = errorMessage
    ? `<p class="alert" role="alert">${escapeHtml(errorMessage)}</p>`
    : '';

  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>MyFitPenPal | Acesso exclusivo</title>
    <meta name="robots" content="noindex,nofollow" />
    <style>
      *{box-sizing:border-box}
      body{margin:0;min-height:100dvh;display:grid;place-items:center;padding:24px;background:#f7f8f7;color:#111318;font-family:system-ui,-apple-system,sans-serif;line-height:1.5}
      main{width:100%;max-width:440px;background:#fff;border:1px solid #e5e7eb;border-radius:16px;padding:32px;display:grid;gap:16px}
      .brand{margin:0;font-size:14px;font-weight:700;color:#176b58;letter-spacing:-0.01em}
      h1{margin:0;font-size:24px;line-height:1.25;letter-spacing:-0.025em}
      p{margin:0;font-size:15px;color:#4b5563}
      .actions{display:grid;gap:10px;margin-top:4px}
      .btn{display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:0 18px;border-radius:10px;font-size:14px;font-weight:600;text-decoration:none;border:1px solid transparent;cursor:pointer}
      .btn-primary{background:#176b58;color:#fff}
      .btn-secondary{background:#fff;color:#111318;border-color:#d1d5db}
      .alert{padding:10px 12px;border-radius:8px;background:#fff1f2;color:#9f1239;border:1px solid #fecdd3;font-size:13px}
      .note{font-size:13px;color:#6b7280}
      footer{display:flex;justify-content:space-between;gap:12px;padding-top:12px;border-top:1px solid #e5e7eb;font-size:13px}
      footer a{color:#4b5563;text-decoration:none}
    </style>
  </head>
  <body>
    <main>
      <p class="brand">satortenet · MyFitPenPal</p>
      <h1>Área exclusiva para assinantes</h1>
      <p>Organize sua rotina, alimentação e acompanhamento de forma privada e sem anúncios. Entre com a conta satortenet vinculada ao e-mail da sua compra.</p>
      ${errorHtml}
      <div class="actions">
        <a class="btn btn-primary" href="/api/v1/auth/sso/start">Já comprei · Entrar com minha conta</a>
        ${checkoutHtml}
      </div>
      <footer>
        <a href="${escapeHtml(accountUrl)}/">Minha conta</a>
        <a href="${escapeHtml(hubUrl)}">Portal satortenet</a>
      </footer>
    </main>
  </body>
</html>`;
}

function renderPaywallPage({ user, accountUrl, hubUrl, checkoutUrl }) {
  const checkoutHtml = checkoutUrl
    ? `<a class="btn btn-primary" href="${escapeHtml(checkoutUrl)}" rel="noopener noreferrer">Adquirir licença na Kiwify</a>`
    : `<p class="note">Se você acabou de comprar, aguarde alguns instantes pela confirmação ou entre em contato com o suporte informando seu e-mail.</p>`;

  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>MyFitPenPal | Licença necessária</title>
    <meta name="robots" content="noindex,nofollow" />
    <style>
      *{box-sizing:border-box}
      body{margin:0;min-height:100dvh;display:grid;place-items:center;padding:24px;background:#f7f8f7;color:#111318;font-family:system-ui,-apple-system,sans-serif;line-height:1.5}
      main{width:100%;max-width:460px;background:#fff;border:1px solid #e5e7eb;border-radius:16px;padding:32px;display:grid;gap:16px}
      .brand{margin:0;font-size:14px;font-weight:700;color:#176b58}
      h1{margin:0;font-size:23px;line-height:1.25;letter-spacing:-0.02em}
      p{margin:0;font-size:15px;color:#4b5563}
      .pill{padding:10px 12px;border-radius:8px;background:#f3f4f6;font-size:13px;color:#111318}
      .actions{display:grid;gap:10px;margin-top:4px}
      form{margin:0}
      .btn{width:100%;display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:0 18px;border-radius:10px;font:inherit;font-size:14px;font-weight:600;text-decoration:none;border:1px solid transparent;cursor:pointer}
      .btn-primary{background:#176b58;color:#fff}
      .btn-secondary{background:#fff;color:#111318;border-color:#d1d5db}
      .note{font-size:13px;color:#6b7280}
      footer{display:flex;justify-content:space-between;gap:12px;padding-top:12px;border-top:1px solid #e5e7eb;font-size:13px}
      footer a{color:#4b5563;text-decoration:none}
    </style>
  </head>
  <body>
    <main>
      <p class="brand">satortenet · MyFitPenPal</p>
      <h1>Nenhuma licença ativa encontrada</h1>
      <p>Você está autenticado, mas esta conta ainda não possui acesso ativo ao MyFitPenPal.</p>
      <p class="pill">Conta atual: <strong>${escapeHtml(user.email)}</strong></p>
      <div class="actions">
        ${checkoutHtml}
        <a class="btn btn-secondary" href="${escapeHtml(accountUrl)}/">Gerenciar minha conta</a>
        <form method="post" action="/api/v1/auth/logout">
          <button type="submit" class="btn btn-secondary">Sair / trocar de conta</button>
        </form>
      </div>
      <footer>
        <a href="${escapeHtml(hubUrl)}/contato">Suporte</a>
        <a href="${escapeHtml(hubUrl)}">Portal satortenet</a>
      </footer>
    </main>
  </body>
</html>`;
}

async function callAccountInternal(env, path, payload) {
  return env.ACCOUNT_SERVICE.fetch(`https://account.internal${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
  });
}

async function verifyRequestSession(request, env) {
  const token = readCookie(request, SESSION_COOKIE);
  if (!token || token.length < 32 || !env.ACCOUNT_SERVICE) {
    return { authenticated: false, user: null, hasActiveEntitlement: false, entitlement: null };
  }
  try {
    const resp = await callAccountInternal(env, '/api/v1/internal/sessions/verify', {
      productId: PRODUCT_ID,
      token,
    });
    if (!resp.ok) {
      return { authenticated: false, user: null, hasActiveEntitlement: false, entitlement: null };
    }
    return await resp.json();
  } catch {
    return { authenticated: false, user: null, hasActiveEntitlement: false, entitlement: null };
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;
    const { method } = request;
    const accountUrl = (env.ACCOUNT_URL || DEFAULT_ACCOUNT_URL).replace(/\/+$/, '');
    const hubUrl = (env.HUB_URL || DEFAULT_HUB_URL).replace(/\/+$/, '');
    const checkoutUrl = getSafeCheckoutUrl(env);
    const authEnforced = Boolean(env.ACCOUNT_SERVICE) || env.REQUIRE_AUTH === 'true';
    const syncAvailable = hasDatabase(env);

    if (pathname === '/api/v1/health' && method === 'GET') {
      return json({
        status: 'ok',
        service: 'satortenet-myfitpenpal',
        version: '1.1.0',
        sync: syncAvailable,
        dbConfigured: Boolean(env.HYPERDRIVE?.connectionString),
        authMode: authEnforced ? 'satortenet_sso' : 'local_dev',
        checkoutConfigured: Boolean(checkoutUrl),
        pushConfigured: isVapidConfigured({
          publicKey: env.VAPID_PUBLIC_KEY,
          privateKey: env.VAPID_PRIVATE_KEY,
        }),
      });
    }

    if (pathname === '/api/v1/auth/sso/start' && method === 'GET') {
      const state = generateToken(24);
      const verifier = generateToken(32);
      const challenge = await sha256Base64Url(verifier);
      const callbackUrl = `${url.origin}/api/v1/auth/sso/callback`;
      const target = new URL('/entrar', accountUrl);
      target.searchParams.set('client_id', PRODUCT_ID);
      target.searchParams.set('redirect_uri', callbackUrl);
      target.searchParams.set('code_challenge', challenge);
      target.searchParams.set('state', state);

      return new Response(null, {
        status: 302,
        headers: {
          ...BASE_SECURITY_HEADERS,
          Location: target.toString(),
          'Cache-Control': 'no-store',
          'Set-Cookie': `${OIDC_COOKIE}=${state}.${verifier}; Path=/; Max-Age=600; HttpOnly; Secure; SameSite=Lax`,
        },
      });
    }

    if (pathname === '/api/v1/auth/sso/callback' && method === 'GET') {
      const clearOidc = `${OIDC_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
      const code = (url.searchParams.get('code') || '').trim();
      const state = (url.searchParams.get('state') || '').trim();
      const rawCookie = readCookie(request, OIDC_COOKIE) || '';
      const dotIdx = rawCookie.indexOf('.');
      const storedState = dotIdx > 0 ? rawCookie.slice(0, dotIdx) : '';
      const verifier = dotIdx > 0 ? rawCookie.slice(dotIdx + 1) : '';

      if (
        !env.ACCOUNT_SERVICE ||
        code.length < 32 ||
        state.length < 24 ||
        verifier.length < 43 ||
        !constantTimeEqual(state, storedState)
      ) {
        return new Response(null, {
          status: 302,
          headers: {
            ...BASE_SECURITY_HEADERS,
            Location: `${url.origin}/?sso_error=1`,
            'Set-Cookie': clearOidc,
            'Cache-Control': 'no-store',
          },
        });
      }

      try {
        const exchangeResp = await callAccountInternal(env, '/api/v1/internal/sessions/exchange', {
          code,
          codeVerifier: verifier,
          clientId: PRODUCT_ID,
          redirectUri: `${url.origin}/api/v1/auth/sso/callback`,
        });
        if (!exchangeResp.ok) {
          return new Response(null, {
            status: 302,
            headers: {
              ...BASE_SECURITY_HEADERS,
              Location: `${url.origin}/?sso_error=1`,
              'Set-Cookie': clearOidc,
              'Cache-Control': 'no-store',
            },
          });
        }
        const exchanged = await exchangeResp.json();
        const sessionToken = typeof exchanged.sessionToken === 'string' ? exchanged.sessionToken : '';
        const ttl =
          Number.isInteger(exchanged.expiresIn) && exchanged.expiresIn > 0
            ? exchanged.expiresIn
            : DEFAULT_SESSION_TTL;
        if (sessionToken.length < 32) {
          return new Response(null, {
            status: 302,
            headers: {
              ...BASE_SECURITY_HEADERS,
              Location: `${url.origin}/?sso_error=1`,
              'Set-Cookie': clearOidc,
              'Cache-Control': 'no-store',
            },
          });
        }
        const headers = new Headers({
          ...BASE_SECURITY_HEADERS,
          Location: `${url.origin}/`,
          'Cache-Control': 'no-store',
        });
        headers.append(
          'Set-Cookie',
          `${SESSION_COOKIE}=${sessionToken}; Path=/; Max-Age=${ttl}; HttpOnly; Secure; SameSite=Lax`,
        );
        headers.append('Set-Cookie', clearOidc);
        return new Response(null, { status: 302, headers });
      } catch {
        return new Response(null, {
          status: 302,
          headers: {
            ...BASE_SECURITY_HEADERS,
            Location: `${url.origin}/?sso_error=1`,
            'Set-Cookie': clearOidc,
            'Cache-Control': 'no-store',
          },
        });
      }
    }

    if (pathname === '/api/v1/auth/logout' && method === 'POST') {
      const csrfError = assertSameOrigin(request, url);
      if (csrfError) return csrfError;
      const token = readCookie(request, SESSION_COOKIE);
      if (token && token.length >= 32 && env.ACCOUNT_SERVICE) {
        await callAccountInternal(env, '/api/v1/internal/sessions/revoke', {
          productId: PRODUCT_ID,
          token,
        }).catch(() => {});
      }
      const clearSession = `${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
      const accept = request.headers.get('Accept') || '';
      if (accept.includes('application/json')) {
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: {
            ...BASE_SECURITY_HEADERS,
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store',
            'Set-Cookie': clearSession,
          },
        });
      }
      return new Response(null, {
        status: 303,
        headers: {
          ...BASE_SECURITY_HEADERS,
          Location: `${url.origin}/`,
          'Cache-Control': 'no-store',
          'Set-Cookie': clearSession,
        },
      });
    }

    // Public icons/manifest remain reachable for mobile homescreen/favicons
    if (isPublicStaticAsset(pathname)) {
      return env.ASSETS.fetch(request);
    }

    // Protected mode (production / staging with ACCOUNT_SERVICE bound)
    if (authEnforced) {
      const session = await verifyRequestSession(request, env);
      if (!session.authenticated || !session.user) {
        if (pathname.startsWith('/api/')) {
          return json({ error: 'authentication_required' }, 401);
        }
        const errorMessage = url.searchParams.get('sso_error')
          ? 'Não foi possível concluir o login agora. Tente novamente.'
          : null;
        return htmlResponse(renderGatePage({ accountUrl, hubUrl, checkoutUrl, errorMessage }), 200);
      }
      if (!session.hasActiveEntitlement) {
        if (pathname.startsWith('/api/')) {
          return json({ error: 'entitlement_required', productId: PRODUCT_ID }, 403);
        }
        return htmlResponse(
          renderPaywallPage({ user: session.user, accountUrl, hubUrl, checkoutUrl }),
          200,
        );
      }

      if (pathname === '/api/v1/me') {
        if (method !== 'GET') return json({ error: 'method_not_allowed' }, 405);
        return json({
          user: session.user,
          entitlement: session.entitlement,
          syncEnabled: syncAvailable,
          accountUrl,
          hubUrl,
        });
      }

      if (pathname === '/api/v1/me/state') {
        if (!syncAvailable) {
          return json({ error: 'sync_unavailable' }, 503);
        }
        if (method === 'GET') {
          try {
            const row = await withUserTransaction(env, session.user.id, async (client) => {
              const res = await client.query(
                `SELECT schema_version, revision, state, updated_at
                 FROM user_app_states
                 WHERE user_id = $1`,
                [session.user.id],
              );
              return res.rows[0] ?? null;
            });
            if (!row) {
              return json({
                exists: false,
                schemaVersion: 1,
                revision: 0,
                state: null,
                updatedAt: null,
              });
            }
            return json({
              exists: true,
              schemaVersion: Number(row.schema_version),
              revision: Number(row.revision),
              state: row.state,
              updatedAt:
                row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
            });
          } catch {
            return json({ error: 'state_unavailable' }, 503);
          }
        }
        if (method === 'PUT') {
          const csrfError = assertSameOrigin(request, url);
          if (csrfError) return csrfError;
          const parsed = await readJsonWithLimit(request, MAX_STATE_BYTES);
          if (parsed.error) return parsed.error;
          const body = parsed.data;
          if (!body.state || typeof body.state !== 'object' || Array.isArray(body.state)) {
            return json({ error: 'invalid_state' }, 400);
          }
          const expectedRevision =
            body.expectedRevision === undefined ? 0 : Number(body.expectedRevision);
          if (!Number.isInteger(expectedRevision) || expectedRevision < 0) {
            return json({ error: 'invalid_revision' }, 400);
          }
          const schemaVersion = body.schemaVersion === undefined ? 1 : Number(body.schemaVersion);
          if (!Number.isInteger(schemaVersion) || schemaVersion < 1) {
            return json({ error: 'invalid_schema_version' }, 400);
          }
          const force = body.force === true;
          const cleanState = sanitizePersistedState(body.state);
          const stateJson = JSON.stringify(cleanState);

          try {
            const outcome = await withUserTransaction(env, session.user.id, async (client) => {
              const existingRes = await client.query(
                `SELECT revision, updated_at
                 FROM user_app_states
                 WHERE user_id = $1
                 FOR UPDATE`,
                [session.user.id],
              );
              const existing = existingRes.rows[0] ?? null;

              if (!existing) {
                if (!force && expectedRevision !== 0) {
                  return {
                    conflict: true,
                    serverRevision: 0,
                    serverUpdatedAt: null,
                  };
                }
                const insertRes = await client.query(
                  `INSERT INTO user_app_states (user_id, schema_version, revision, state)
                   VALUES ($1, $2, 1, $3::jsonb)
                   RETURNING revision, updated_at`,
                  [session.user.id, schemaVersion, stateJson],
                );
                const row = insertRes.rows[0];
                return {
                  conflict: false,
                  revision: Number(row.revision),
                  updatedAt:
                    row.updated_at instanceof Date
                      ? row.updated_at.toISOString()
                      : String(row.updated_at),
                };
              }

              const serverRevision = Number(existing.revision);
              const serverUpdatedAt =
                existing.updated_at instanceof Date
                  ? existing.updated_at.toISOString()
                  : String(existing.updated_at);

              if (!force && expectedRevision !== serverRevision) {
                return {
                  conflict: true,
                  serverRevision,
                  serverUpdatedAt,
                };
              }

              const updateRes = await client.query(
                `UPDATE user_app_states
                 SET schema_version = $2,
                     revision = revision + 1,
                     state = $3::jsonb
                 WHERE user_id = $1
                 RETURNING revision, updated_at`,
                [session.user.id, schemaVersion, stateJson],
              );
              const row = updateRes.rows[0];
              return {
                conflict: false,
                revision: Number(row.revision),
                updatedAt:
                  row.updated_at instanceof Date
                    ? row.updated_at.toISOString()
                    : String(row.updated_at),
              };
            });

            if (outcome.conflict) {
              return json(
                {
                  error: 'revision_conflict',
                  serverRevision: outcome.serverRevision,
                  serverUpdatedAt: outcome.serverUpdatedAt,
                },
                409,
              );
            }

            return json({
              ok: true,
              revision: outcome.revision,
              updatedAt: outcome.updatedAt,
            });
          } catch {
            return json({ error: 'state_save_failed' }, 503);
          }
        }
        return json({ error: 'method_not_allowed' }, 405);
      }

      if (pathname === '/api/v1/me/export') {
        if (method !== 'GET') return json({ error: 'method_not_allowed' }, 405);
        if (!syncAvailable) {
          return json({ error: 'sync_unavailable' }, 503);
        }
        try {
          const row = await withUserTransaction(env, session.user.id, async (client) => {
            const res = await client.query(
              `SELECT schema_version, revision, state, updated_at
               FROM user_app_states
               WHERE user_id = $1`,
              [session.user.id],
            );
            return res.rows[0] ?? null;
          });
          const payload = {
            exportedAt: new Date().toISOString(),
            product: PRODUCT_ID,
            schemaVersion: row ? Number(row.schema_version) : 1,
            revision: row ? Number(row.revision) : 0,
            updatedAt: row
              ? row.updated_at instanceof Date
                ? row.updated_at.toISOString()
                : String(row.updated_at)
              : null,
            account: {
              id: session.user.id,
              email: session.user.email,
              displayName: session.user.displayName ?? null,
            },
            entitlement: session.entitlement ?? null,
            data: row ? sanitizePersistedState(row.state) : sanitizePersistedState({}),
          };
          return new Response(JSON.stringify(payload, null, 2), {
            status: 200,
            headers: {
              ...BASE_SECURITY_HEADERS,
              'Content-Type': 'application/json; charset=utf-8',
              'Content-Disposition': 'attachment; filename="MyFitPenPal-dados-pessoais.json"',
              'Cache-Control': 'private, no-store',
            },
          });
        } catch {
          return json({ error: 'export_failed' }, 503);
        }
      }

      if (pathname === '/api/v1/me/push/status') {
        if (method !== 'GET') return json({ error: 'method_not_allowed' }, 405);
        const configured = isVapidConfigured({
          publicKey: env.VAPID_PUBLIC_KEY,
          privateKey: env.VAPID_PRIVATE_KEY,
        });
        let subscriptions = [];
        if (syncAvailable) {
          try {
            subscriptions = await withUserTransaction(env, session.user.id, async (client) => {
              const res = await client.query(
                `SELECT id, endpoint, timezone, active, last_accepted_at, created_at
                   FROM push_subscriptions
                  WHERE user_id = $1 AND active = true AND revoked_at IS NULL
                  ORDER BY updated_at DESC`,
                [session.user.id],
              );
              return res.rows.map((r) => ({
                id: r.id,
                endpoint: r.endpoint,
                timezone: r.timezone,
                active: Boolean(r.active),
                lastAcceptedAt: r.last_accepted_at ? new Date(r.last_accepted_at).toISOString() : null,
                createdAt: r.created_at ? new Date(r.created_at).toISOString() : null,
              }));
            });
          } catch {
            subscriptions = [];
          }
        }
        return json({
          configured,
          vapidPublicKey: configured ? env.VAPID_PUBLIC_KEY.trim() : null,
          subscriptions,
        });
      }

      if (pathname === '/api/v1/me/push/subscriptions' && method === 'POST') {
        const csrfError = assertSameOrigin(request, url);
        if (csrfError) return csrfError;
        if (!syncAvailable) return json({ error: 'sync_unavailable' }, 503);
        const parsed = await readJsonWithLimit(request, MAX_CONTROL_BYTES);
        if (parsed.error) return parsed.error;
        const endpoint = typeof parsed.data.endpoint === 'string' ? parsed.data.endpoint.trim() : '';
        const p256dh = typeof parsed.data.keys?.p256dh === 'string' ? parsed.data.keys.p256dh.trim() : '';
        const authSecret = typeof parsed.data.keys?.auth === 'string' ? parsed.data.keys.auth.trim() : '';
        const timezone =
          typeof parsed.data.timezone === 'string' && parsed.data.timezone.trim().length >= 3
            ? parsed.data.timezone.trim().slice(0, 64)
            : 'America/Sao_Paulo';
        let parsedEndpoint;
        try {
          parsedEndpoint = new URL(endpoint);
        } catch {
          return json({ error: 'invalid_endpoint' }, 400);
        }
        if (
          parsedEndpoint.protocol !== 'https:' ||
          endpoint.length < 16 ||
          endpoint.length > 2048 ||
          p256dh.length < 40 ||
          authSecret.length < 8
        ) {
          return json({ error: 'invalid_subscription' }, 400);
        }
        try {
          const userAgent = (request.headers.get('User-Agent') || '').slice(0, 512) || null;
          const row = await withUserTransaction(env, session.user.id, async (client) => {
            const res = await client.query(
              `INSERT INTO push_subscriptions (user_id, endpoint, p256dh, auth_secret, user_agent, timezone, active, revoked_at, last_error_code)
               VALUES ($1, $2, $3, $4, $5, $6, true, NULL, NULL)
               ON CONFLICT (user_id, endpoint)
               DO UPDATE SET p256dh = EXCLUDED.p256dh,
                             auth_secret = EXCLUDED.auth_secret,
                             user_agent = EXCLUDED.user_agent,
                             timezone = EXCLUDED.timezone,
                             active = true,
                             revoked_at = NULL,
                             last_error_code = NULL
               RETURNING id, endpoint, timezone, active`,
              [session.user.id, endpoint, p256dh, authSecret, userAgent, timezone],
            );
            return res.rows[0];
          });
          return json({ ok: true, subscription: row }, 201);
        } catch {
          return json({ error: 'push_subscribe_failed' }, 503);
        }
      }

      const pushDelMatch = /^\/api\/v1\/me\/push\/subscriptions\/([^/]+)$/.exec(pathname);
      if (pushDelMatch && method === 'DELETE') {
        const csrfError = assertSameOrigin(request, url);
        if (csrfError) return csrfError;
        if (!syncAvailable) return json({ error: 'sync_unavailable' }, 503);
        const subId = pushDelMatch[1];
        if (!UUID_RE.test(subId)) return json({ error: 'invalid_id' }, 400);
        try {
          await withUserTransaction(env, session.user.id, async (client) => {
            await client.query(
              `UPDATE push_subscriptions
                  SET active = false, revoked_at = now()
                WHERE id = $1 AND user_id = $2`,
              [subId, session.user.id],
            );
          });
          return json({ ok: true, revoked: true });
        } catch {
          return json({ error: 'push_revoke_failed' }, 503);
        }
      }

      if (pathname === '/api/v1/me/push/test' && method === 'POST') {
        const csrfError = assertSameOrigin(request, url);
        if (csrfError) return csrfError;
        if (!syncAvailable) return json({ error: 'sync_unavailable' }, 503);
        const vapid = {
          publicKey: env.VAPID_PUBLIC_KEY,
          privateKey: env.VAPID_PRIVATE_KEY,
          subject: env.VAPID_SUBJECT || 'mailto:contato@satortenet.com',
        };
        if (!isVapidConfigured(vapid)) {
          return json({ error: 'push_unconfigured' }, 503);
        }
        try {
          const subs = await withUserTransaction(env, session.user.id, async (client) => {
            const res = await client.query(
              `SELECT id, endpoint, p256dh, auth_secret
                 FROM push_subscriptions
                WHERE user_id = $1 AND active = true AND revoked_at IS NULL`,
              [session.user.id],
            );
            return res.rows;
          });
          let sent = 0;
          const revokedIds = [];
          for (const sub of subs) {
            const outcome = await sendWebPushNotification({
              endpoint: sub.endpoint,
              vapid,
              keys: { p256dh: sub.p256dh, auth: sub.auth_secret },
              payload: {
                title: 'MyFitPenPal',
                body: 'Alertas em segundo plano funcionando perfeitamente neste aparelho!',
                tag: 'mfp-push-test',
                url: '/?agenda=1',
              },
              fetchImpl: env.__pushFetch,
            });
            if (outcome.status === 'accepted') sent += 1;
            else if (outcome.status === 'revoked_gone') revokedIds.push(sub.id);
          }
          if (revokedIds.length > 0) {
            await withUserTransaction(env, session.user.id, async (client) => {
              await client.query(
                `UPDATE push_subscriptions
                    SET active = false, revoked_at = now(), last_error_code = 'HTTP_410'
                  WHERE id = ANY($1::uuid[]) AND user_id = $2`,
                [revokedIds, session.user.id],
              );
            }).catch(() => {});
          }
          return json({ ok: true, sent, total: subs.length });
        } catch {
          return json({ error: 'push_test_failed' }, 503);
        }
      }

      if (pathname.startsWith('/exercises-media/') && (method === 'GET' || method === 'HEAD')) {
        const file = pathname.slice('/exercises-media/'.length);
        const slug = file.endsWith('.webp') ? file.slice(0, -5) : '';
        if (!slug || !EXERCISE_SLUG_RE.test(slug) || !env.MEDIA_BUCKET) {
          return new Response('Not Found', { status: 404, headers: BASE_SECURITY_HEADERS });
        }
        const obj = await env.MEDIA_BUCKET.get(`myfitpenpal/exercises/${slug}.webp`);
        if (!obj) {
          return new Response('Not Found', { status: 404, headers: BASE_SECURITY_HEADERS });
        }
        return new Response(method === 'HEAD' ? null : obj.body, {
          status: 200,
          headers: {
            ...BASE_SECURITY_HEADERS,
            'Content-Type': 'image/webp',
            'Cache-Control': 'public, max-age=31536000, immutable',
          },
        });
      }

      if (pathname === '/api/v1/me/data') {
        if (method !== 'DELETE') return json({ error: 'method_not_allowed' }, 405);
        const csrfError = assertSameOrigin(request, url);
        if (csrfError) return csrfError;
        if (!syncAvailable) {
          return json({ error: 'sync_unavailable' }, 503);
        }
        const parsed = await readJsonWithLimit(request, MAX_CONTROL_BYTES);
        if (parsed.error) return parsed.error;
        if (parsed.data.confirm !== 'EXCLUIR') {
          return json({ error: 'confirmation_required' }, 400);
        }
        try {
          await withUserTransaction(env, session.user.id, async (client) => {
            await client.query(`DELETE FROM push_deliveries WHERE user_id = $1`, [session.user.id]);
            await client.query(`DELETE FROM push_subscriptions WHERE user_id = $1`, [session.user.id]);
            await client.query(`DELETE FROM user_app_states WHERE user_id = $1`, [session.user.id]);
          });
          return json({
            ok: true,
            deleted: true,
            deletedAt: new Date().toISOString(),
          });
        } catch {
          return json({ error: 'delete_failed' }, 503);
        }
      }
    }

    // Standard API routes
    if (pathname.startsWith('/api/')) {
      if (method !== 'GET') return json({ error: 'method_not_allowed' }, 405);
      if (pathname === '/api/v1/catalog') {
        if (!syncAvailable) return json({ catalog: foodCatalog, source: 'bundled' });
        try {
          const catalog = await withCatalogRead(env, async (client) => {
            const res = await client.query(
              `SELECT source_code, name, category, preparation, energy_kcal, protein_g, carbs_g, fat_g, source
               FROM food_catalog
               ORDER BY name
               LIMIT 1000`,
            );
            return res.rows;
          });
          return json({ catalog, source: 'neon' });
        } catch {
          return json({ error: 'catalog_unavailable' }, 503);
        }
      }
      if (pathname.startsWith('/api/v1/me')) return json({ error: 'authentication_required' }, 401);
      return json({ error: 'not_found' }, 404);
    }

    const asset = await env.ASSETS.fetch(request);
    const headers = new Headers(asset.headers);
    for (const [k, v] of Object.entries(BASE_SECURITY_HEADERS)) {
      headers.set(k, v);
    }
    const contentType = headers.get('Content-Type') || '';
    if (pathname === '/sw.js') {
      headers.set('Cache-Control', 'no-cache');
    } else if (
      pathname.startsWith('/editorial/') ||
      pathname.startsWith('/assets/') ||
      pathname.startsWith('/icons/')
    ) {
      headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    } else if (contentType.includes('text/html')) {
      headers.set('Cache-Control', 'private, no-store');
    }
    return new Response(asset.body, { status: asset.status, headers });
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(runPushScheduler(env, event?.scheduledTime || Date.now(), env.__pushFetch));
  },
};
