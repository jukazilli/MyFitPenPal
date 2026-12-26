import { neon } from '@neondatabase/serverless';
import { foodCatalog } from '../src/diet-food-catalog.mjs';

const PRODUCT_ID = 'myfitpenpal';
const SESSION_COOKIE = '__Host-satortenet_session';
const OIDC_COOKIE = '__Host-satortenet_mfp_oidc';
const DEFAULT_ACCOUNT_URL = 'https://account.satortenet.com';
const DEFAULT_HUB_URL = 'https://satortenet.com';
const DEFAULT_SESSION_TTL = 60 * 60 * 24 * 7;

const BASE_SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'",
};

const json = (body, status = 200) =>
  Response.json(body, {
    status,
    headers: {
      ...BASE_SECURITY_HEADERS,
      'Cache-Control': 'no-store',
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

function renderGatePage({ accountUrl, hubUrl, checkoutUrl, errorMessage }) {
  const checkoutHtml = checkoutUrl
    ? `<a class="btn btn-secondary" href="${escapeHtml(checkoutUrl)}" rel="noopener noreferrer">Adquirir acesso na Kiwify</a>`
    : `<p class="note">Vendas abertas em breve pela Kiwify. Se você já adquiriu seu acesso, entre com o e-mail da compra.</p>`;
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

    if (pathname === '/api/v1/health' && method === 'GET') {
      return json({
        status: 'ok',
        service: 'satortenet-myfitpenpal',
        version: '0.2.0',
        sync: false,
        authMode: authEnforced ? 'satortenet_sso' : 'local_dev',
        checkoutConfigured: Boolean(checkoutUrl),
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
      if (pathname === '/api/v1/me' && method === 'GET') {
        return json({ user: session.user, entitlement: session.entitlement });
      }
    }

    // Standard API routes
    if (pathname.startsWith('/api/')) {
      if (method !== 'GET') return json({ error: 'method_not_allowed' }, 405);
      if (pathname === '/api/v1/catalog') {
        if (!env.DATABASE_URL) return json({ catalog: foodCatalog, source: 'bundled' });
        try {
          const sql = neon(env.DATABASE_URL);
          const catalog =
            await sql`SELECT source_code,name,category,preparation,energy_kcal,protein_g,carbs_g,fat_g,source FROM food_catalog ORDER BY name LIMIT 1000`;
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
    if (contentType.includes('text/html')) {
      headers.set('Cache-Control', 'private, no-store');
    }
    return new Response(asset.body, { status: asset.status, headers });
  },
};
