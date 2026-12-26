import test from 'node:test';
import assert from 'node:assert/strict';
import {
  encryptWebPushPayload,
  generateVapidKeypair,
  isVapidConfigured,
  sendWebPushNotification,
} from '../worker/web-push.mjs';
import {
  buildPushDedupeKey,
  buildPushMessage,
  isWithinQuietHours,
  localNowForTimezone,
  runPushScheduler,
} from '../worker/push-scheduler.mjs';

function b64u(bytes) {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function makeFakeSubKeys() {
  const kp = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const rawPub = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey));
  const auth = crypto.getRandomValues(new Uint8Array(16));
  return { p256dh: b64u(rawPub), auth: b64u(auth) };
}

test('Web Push RFC 8291 encryption and VAPID ES256 send (201 / 410 / skipped)', async () => {
  assert.equal(isVapidConfigured({}), false);
  const vapid = await generateVapidKeypair();
  assert.equal(isVapidConfigured(vapid), true);

  const subKeys = await makeFakeSubKeys();
  const encrypted = await encryptWebPushPayload(JSON.stringify({ title: 'MyFitPenPal', body: 'Teste' }), subKeys);
  assert.ok(encrypted instanceof Uint8Array && encrypted.byteLength > 86);

  const skipped = await sendWebPushNotification({
    endpoint: 'https://fcm.googleapis.com/fcm/send/abc123',
    vapid: {},
  });
  assert.equal(skipped.status, 'skipped_unconfigured');

  let captured;
  const accepted = await sendWebPushNotification({
    endpoint: 'https://fcm.googleapis.com/fcm/send/abc123',
    vapid,
    keys: subKeys,
    payload: { title: 'MyFitPenPal', body: 'Aviso' },
    fetchImpl: async (url, init) => {
      captured = { url, init };
      return new Response(null, { status: 201 });
    },
  });
  assert.equal(accepted.status, 'accepted');
  assert.equal(captured.init.headers['Content-Encoding'], 'aes128gcm');
  assert.ok(captured.init.headers.Authorization.startsWith('vapid t='));

  const gone = await sendWebPushNotification({
    endpoint: 'https://fcm.googleapis.com/fcm/send/gone',
    vapid,
    keys: subKeys,
    payload: { title: 'MyFitPenPal', body: 'Aviso' },
    fetchImpl: async () => new Response(null, { status: 410 }),
  });
  assert.equal(gone.status, 'revoked_gone');
  assert.equal(gone.errorCode, 'HTTP_410');

  const badEndpoint = await sendWebPushNotification({
    endpoint: 'http://insecure.local/push',
    vapid,
  });
  assert.equal(badEndpoint.status, 'failed');
});

test('Push scheduler respects quiet hours, privacy default, and dedupe', async () => {
  const nowSp = localNowForTimezone('America/Sao_Paulo', Date.parse('2026-12-26T15:00:00Z'));
  assert.equal(nowSp.date, '2026-12-26');
  assert.equal(nowSp.time, '12:00');

  assert.equal(isWithinQuietHours({ quietHoursEnabled: true, quietStart: '22:00', quietEnd: '07:00' }, { time: '23:30' }), true);
  assert.equal(isWithinQuietHours({ quietHoursEnabled: true, quietStart: '22:00', quietEnd: '07:00' }, { time: '12:00' }), false);

  const discreet = buildPushMessage({ kind: 'application', id: '1', name: 'Segredo 1mg', date: '2026-12-26', time: '12:00' }, true);
  assert.equal(discreet.body.includes('Segredo'), false, 'Aplicações nunca expõem nome do medicamento na tela bloqueada');

  const vapid = await generateVapidKeypair();
  const subKeys = await makeFakeSubKeys();
  const deliveries = new Set();
  const sentCalls = [];
  const fakeEnv = {
    VAPID_PUBLIC_KEY: vapid.publicKey,
    VAPID_PRIVATE_KEY: vapid.privateKey,
    __schedulerDbRunner: async (fn) =>
      fn({
        query: async (sql, params = []) => {
          if (sql.includes('DELETE FROM push_deliveries')) return { rows: [] };
          if (sql.includes('FROM push_subscriptions')) {
            return {
              rows: [
                {
                  id: 'sub-1',
                  user_id: '11111111-1111-4111-8111-111111111111',
                  endpoint: 'https://fcm.googleapis.com/fcm/send/device1',
                  p256dh: subKeys.p256dh,
                  auth_secret: subKeys.auth,
                  timezone: 'America/Sao_Paulo',
                  state: {
                    preferences: { deviceNotices: true },
                    reminders: [{ id: 'rem-1', name: 'Beber água', date: '2026-12-26', time: '11:55', recurrence: { frequency: 'once' } }],
                  },
                },
              ],
            };
          }
          if (sql.includes('INSERT INTO push_deliveries')) {
            const key = `${params[0]}:${params[1]}`;
            if (deliveries.has(key)) return { rows: [] };
            deliveries.add(key);
            return { rows: [{ id: 'del-1' }] };
          }
          return { rows: [] };
        },
      }),
  };

  const mockFetch = async (url) => {
    sentCalls.push(url);
    return new Response(null, { status: 201 });
  };

  const r1 = await runPushScheduler(fakeEnv, Date.parse('2026-12-26T15:00:00Z'), mockFetch);
  const r2 = await runPushScheduler(fakeEnv, Date.parse('2026-12-26T15:05:00Z'), mockFetch);
  assert.equal(r1.ran, true);
  assert.equal(r1.pushesSent, 1);
  assert.equal(r2.pushesSent, 0, 'Segundo tick não deve duplicar notificação já enviada');
  assert.equal(buildPushDedupeKey({ kind: 'reminder', id: 'rem-1', date: '2026-12-26', time: '11:55' }), 'reminder|rem-1|2026-12-26|11:55');
});
