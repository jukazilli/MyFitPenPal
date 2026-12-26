/**
 * Web Push real (VAPID JWT ES256 + RFC 8291 aes128gcm) usando exclusivamente Web Crypto API.
 * Portado do adaptador do Jinbbe para Cloudflare Workers (zero dependências externas).
 */

function concatBytes(...parts) {
  const total = parts.reduce((sum, p) => sum + p.byteLength, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.byteLength;
  }
  return out;
}

function base64UrlEncode(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(str) {
  const clean = String(str ?? '').trim();
  const padded = clean.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (clean.length % 4)) % 4);
  const raw = atob(padded);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) {
    out[i] = raw.charCodeAt(i);
  }
  return out;
}

async function hmacSha256(keyBytes, data) {
  const key = await crypto.subtle.importKey(
    'raw',
    keyBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, data);
  return new Uint8Array(sig);
}

/**
 * Generates an EC P-256 VAPID keypair ready for Web Push (`publicKey`: 65-byte uncompressed
 * point base64url; `privateKey`: 32-byte JWK `d` scalar base64url).
 */
export async function generateVapidKeypair() {
  const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
    'sign',
    'verify',
  ]);
  const rawPublic = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey));
  const jwkPrivate = await crypto.subtle.exportKey('jwk', kp.privateKey);
  return {
    publicKey: base64UrlEncode(rawPublic),
    privateKey: jwkPrivate.d,
  };
}

/**
 * Encrypts a JSON push payload following RFC 8291 / RFC 8188 (`aes128gcm`).
 */
export async function encryptWebPushPayload(payloadJson, keys) {
  const uaPublic = base64UrlDecode(keys.p256dh);
  const authSecret = base64UrlDecode(keys.auth);
  if (uaPublic.byteLength !== 65 || uaPublic[0] !== 0x04) {
    throw new Error('INVALID_SUBSCRIPTION_P256DH');
  }
  if (authSecret.byteLength < 8) {
    throw new Error('INVALID_SUBSCRIPTION_AUTH');
  }

  const enc = new TextEncoder();
  const asKeyPair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, [
    'deriveBits',
  ]);
  const asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', asKeyPair.publicKey));
  const uaKey = await crypto.subtle.importKey(
    'raw',
    uaPublic,
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    [],
  );
  const ecdhSecret = new Uint8Array(
    await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, asKeyPair.privateKey, 256),
  );

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const prkKey = await hmacSha256(authSecret, ecdhSecret);
  const keyInfo = concatBytes(enc.encode('WebPush: info\0'), uaPublic, asPublic);
  const ikm = await hmacSha256(prkKey, concatBytes(keyInfo, new Uint8Array([0x01])));

  const prk = await hmacSha256(salt, ikm);
  const cek = (
    await hmacSha256(prk, concatBytes(enc.encode('Content-Encoding: aes128gcm\0'), new Uint8Array([0x01])))
  ).slice(0, 16);
  const nonce = (
    await hmacSha256(prk, concatBytes(enc.encode('Content-Encoding: nonce\0'), new Uint8Array([0x01])))
  ).slice(0, 12);

  const rawPayload = enc.encode(payloadJson);
  const paddedPlaintext = concatBytes(rawPayload, new Uint8Array([0x02]));
  const aesKey = await crypto.subtle.importKey('raw', cek, { name: 'AES-GCM' }, false, ['encrypt']);
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: nonce, tagLength: 128 },
      aesKey,
      paddedPlaintext,
    ),
  );

  const header = new Uint8Array(21 + asPublic.byteLength);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, 4096, false);
  header[20] = asPublic.byteLength;
  header.set(asPublic, 21);

  return concatBytes(header, ciphertext);
}

async function createVapidJwt(audience, subject, publicKeyB64, privateKeyB64) {
  const pubRaw = base64UrlDecode(publicKeyB64);
  if (pubRaw.length !== 65 || pubRaw[0] !== 0x04) {
    throw new Error('INVALID_VAPID_PUBLIC_KEY');
  }
  const x = base64UrlEncode(pubRaw.slice(1, 33));
  const y = base64UrlEncode(pubRaw.slice(33, 65));

  const key = await crypto.subtle.importKey(
    'jwk',
    { kty: 'EC', crv: 'P-256', x, y, d: privateKeyB64.trim(), ext: true },
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign'],
  );

  const enc = new TextEncoder();
  const header = base64UrlEncode(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const exp = Math.floor(Date.now() / 1000) + 12 * 3600;
  const payload = base64UrlEncode(enc.encode(JSON.stringify({ aud: audience, exp, sub: subject })));
  const unsigned = `${header}.${payload}`;
  const sig = new Uint8Array(
    await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(unsigned)),
  );
  return `${unsigned}.${base64UrlEncode(sig)}`;
}

export function isVapidConfigured(config) {
  return Boolean(config?.publicKey?.trim() && config?.privateKey?.trim());
}

export async function sendWebPushNotification({
  endpoint,
  vapid,
  keys,
  payload,
  ttlSeconds = 900,
  fetchImpl,
}) {
  if (!isVapidConfigured(vapid)) {
    return { status: 'skipped_unconfigured', errorCode: 'PUSH_UNCONFIGURED' };
  }

  let audience;
  try {
    const parsed = new URL(endpoint);
    if (parsed.protocol !== 'https:') {
      return { status: 'failed', errorCode: 'INVALID_ENDPOINT' };
    }
    audience = parsed.origin;
  } catch {
    return { status: 'failed', errorCode: 'INVALID_ENDPOINT' };
  }

  const subject = vapid.subject?.trim() || 'mailto:contato@satortenet.com';
  const fx = fetchImpl ?? ((url, init) => fetch(url, init));

  try {
    const jwt = await createVapidJwt(audience, subject, vapid.publicKey.trim(), vapid.privateKey.trim());
    const headers = {
      TTL: String(Math.max(60, Math.min(86400, ttlSeconds))),
      Authorization: `vapid t=${jwt}, k=${vapid.publicKey.trim()}`,
      Urgency: 'high',
    };

    let body;
    if (payload && keys?.p256dh && keys?.auth) {
      const encrypted = await encryptWebPushPayload(JSON.stringify(payload), keys);
      body = encrypted;
      headers['Content-Encoding'] = 'aes128gcm';
      headers['Content-Type'] = 'application/octet-stream';
    }

    const res = await fx(endpoint, {
      method: 'POST',
      headers,
      ...(body ? { body } : {}),
    });

    if (res.status === 404 || res.status === 410) {
      return { status: 'revoked_gone', httpStatus: res.status, errorCode: `HTTP_${res.status}` };
    }
    if (res.status >= 200 && res.status < 300) {
      return { status: 'accepted', httpStatus: res.status };
    }
    return { status: 'failed', httpStatus: res.status, errorCode: `HTTP_${res.status}` };
  } catch {
    return { status: 'failed', errorCode: 'VAPID_SEND_ERROR' };
  }
}
