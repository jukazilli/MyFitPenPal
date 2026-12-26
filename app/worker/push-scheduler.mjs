import { migrateRoutine, routineAgenda } from '../src/routine-records.mjs';
import { withSchedulerConnection } from './db.mjs';
import { isVapidConfigured, sendWebPushNotification } from './web-push.mjs';

/**
 * Formats `nowMs` into local `{ date: 'YYYY-MM-DD', time: 'HH:MM' }` in the given IANA timezone.
 */
export function localNowForTimezone(timeZone = 'America/Sao_Paulo', nowMs = Date.now()) {
  let tz = String(timeZone || 'America/Sao_Paulo').trim();
  let parts;
  try {
    parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(new Date(nowMs));
  } catch {
    tz = 'America/Sao_Paulo';
    parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(new Date(nowMs));
  }
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return {
    date: `${map.year}-${map.month}-${map.day}`,
    time: `${map.hour === '24' ? '00' : map.hour}:${map.minute}`,
  };
}

function parseMinutesHHMM(raw) {
  if (typeof raw !== 'string') return null;
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(raw.trim());
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

export function isWithinQuietHours(preferences, localNow) {
  if (!preferences?.quietHoursEnabled) return false;
  const start = parseMinutesHHMM(preferences.quietStart ?? '22:00');
  const end = parseMinutesHHMM(preferences.quietEnd ?? '07:00');
  const current = parseMinutesHHMM(localNow.time);
  if (start === null || end === null || current === null || start === end) return false;
  if (start < end) return current >= start && current < end;
  return current >= start || current < end;
}

export function buildPushDedupeKey(item) {
  return `${item.kind}|${item.id}|${item.date}|${item.time}`.slice(0, 250);
}

/**
 * Builds a privacy-safe Web Push payload.
 * By default sends discreet copy without medication names, dose mg, or symptom details.
 */
export function buildPushMessage(item, showPreview = false) {
  if (showPreview && item.kind === 'reminder') {
    const safeTitle = String(item.name || 'Lembrete da rotina').slice(0, 80);
    return {
      title: 'MyFitPenPal',
      body: `Lembrete: ${safeTitle} (${item.time}). Toque para abrir.`,
      tag: `mfp-${item.kind}-${item.id}`,
      url: '/?agenda=1',
      kind: item.kind,
    };
  }
  if (item.kind === 'application') {
    return {
      title: 'MyFitPenPal',
      body: `Você tem uma aplicação programada às ${item.time}. Toque para consultar.`,
      tag: 'mfp-routine-application',
      url: '/?agenda=1',
      kind: item.kind,
    };
  }
  return {
    title: 'MyFitPenPal',
    body: 'Você tem um aviso pendente na sua rotina. Toque para abrir.',
    tag: 'mfp-routine-reminder',
    url: '/?agenda=1',
    kind: item.kind,
  };
}

/**
 * Cloudflare Cron Trigger entrypoint: checks active subscriptions, evaluates due routine items,
 * deduplicates via `push_deliveries`, and sends encrypted Web Push notifications (RFC 8291/8292).
 */
export async function runPushScheduler(env, nowMs = Date.now(), fetchImpl) {
  const vapid = {
    publicKey: env?.VAPID_PUBLIC_KEY,
    privateKey: env?.VAPID_PRIVATE_KEY,
    subject: env?.VAPID_SUBJECT || 'mailto:contato@satortenet.com',
  };
  if (!isVapidConfigured(vapid)) {
    return { ran: false, reason: 'VAPID_UNCONFIGURED', usersProcessed: 0, pushesSent: 0 };
  }
  if (!env?.HYPERDRIVE?.connectionString && typeof env?.__schedulerDbRunner !== 'function') {
    return { ran: false, reason: 'DB_UNCONFIGURED', usersProcessed: 0, pushesSent: 0 };
  }

  let usersProcessed = 0;
  let pushesSent = 0;
  let revoked = 0;
  let suppressedQuiet = 0;

  await withSchedulerConnection(env, async (client) => {
    // Housekeeping: drop delivery keys older than 30 days
    await client.query(`DELETE FROM push_deliveries WHERE sent_at < now() - interval '30 days'`).catch(() => {});

    const subRes = await client.query(
      `SELECT s.id, s.user_id, s.endpoint, s.p256dh, s.auth_secret, s.timezone, st.state
         FROM push_subscriptions s
         LEFT JOIN user_app_states st ON st.user_id = s.user_id
        WHERE s.active = true AND s.revoked_at IS NULL`,
    );

    const byUser = new Map();
    for (const row of subRes.rows) {
      if (!byUser.has(row.user_id)) {
        byUser.set(row.user_id, { state: row.state ?? {}, subs: [] });
      }
      byUser.get(row.user_id).subs.push(row);
    }

    for (const [userId, group] of byUser.entries()) {
      usersProcessed += 1;
      const migrated = migrateRoutine(group.state && typeof group.state === 'object' ? group.state : {});
      if (migrated.preferences?.deviceNotices === false) continue;

      const tz = group.subs[0]?.timezone || 'America/Sao_Paulo';
      const localNow = localNowForTimezone(tz, nowMs);
      if (isWithinQuietHours(migrated.preferences, localNow)) {
        suppressedQuiet += 1;
        continue;
      }

      const agenda = routineAgenda(migrated, localNow);
      // Only notify items due in the last 24h so old backlog doesn't flood on subscribe
      const minDateMs = Date.parse(`${localNow.date}T00:00:00Z`) - 86_400_000;
      const minDateStr = new Date(minDateMs).toISOString().slice(0, 10);
      const recentDue = agenda.due.filter((item) => item.date >= minDateStr).slice(0, 5);
      if (recentDue.length === 0) continue;

      for (const item of recentDue) {
        const dedupeKey = buildPushDedupeKey(item);
        const ins = await client.query(
          `INSERT INTO push_deliveries (user_id, dedupe_key, kind)
           VALUES ($1, $2, $3)
           ON CONFLICT (user_id, dedupe_key) DO NOTHING
           RETURNING id`,
          [userId, dedupeKey, item.kind],
        );
        if (!ins.rows[0]) continue;

        const payload = buildPushMessage(item, migrated.preferences?.showPushPreview === true);
        for (const sub of group.subs) {
          const result = await sendWebPushNotification({
            endpoint: sub.endpoint,
            vapid,
            keys: { p256dh: sub.p256dh, auth: sub.auth_secret },
            payload,
            fetchImpl,
          });
          if (result.status === 'accepted') {
            pushesSent += 1;
            await client
              .query(
                `UPDATE push_subscriptions
                    SET last_accepted_at = now(), last_error_code = NULL
                  WHERE id = $1`,
                [sub.id],
              )
              .catch(() => {});
          } else if (result.status === 'revoked_gone') {
            revoked += 1;
            await client
              .query(
                `UPDATE push_subscriptions
                    SET active = false, revoked_at = now(), last_error_code = $2
                  WHERE id = $1`,
                [sub.id, result.errorCode ?? 'HTTP_410'],
              )
              .catch(() => {});
          } else if (result.status === 'failed') {
            await client
              .query(
                `UPDATE push_subscriptions
                    SET last_error_code = $2
                  WHERE id = $1`,
                [sub.id, result.errorCode ?? 'FAILED'],
              )
              .catch(() => {});
          }
        }
      }
    }
  });

  return { ran: true, usersProcessed, pushesSent, revoked, suppressedQuiet };
}
