// Web Push (RFC 8291/8292 via backend Worker) + local fallback while app is open.
// Privacy-first: medication names, dose mg, symptoms, and private notes never leave the app in lock-screen notices by default.
export const notificationStorageKey = 'myfitpenpal:notice-seen:v1';
export const notificationKey = (x) => [x.kind, x.id, x.date, x.time].join('|');
export function unreadDue(due, seen) {
  const keys = new Set(seen);
  return due.filter((x) => !keys.has(notificationKey(x)));
}

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) {
    output[i] = raw.charCodeAt(i);
  }
  return output;
}

function getBrowserTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Sao_Paulo';
  } catch {
    return 'America/Sao_Paulo';
  }
}

export function notificationController({ state, agenda, commit, render, toast, btn, meta }) {
  const supported = () =>
    typeof Notification !== 'undefined' && 'serviceWorker' in navigator && window.isSecureContext;
  const pushApiSupported = () => supported() && 'PushManager' in window;
  const isIosSafariNotStandalone = () => {
    const ua = (navigator.userAgent || '').toLowerCase();
    const isIos = /iphone|ipad|ipod/.test(ua);
    const standalone =
      (typeof window.matchMedia === 'function' &&
        window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone === true;
    return isIos && !standalone;
  };

  let busy = false;
  let statusLoaded = false;
  let pushStatus = {
    configured: false,
    vapidPublicKey: null,
    subscriptions: [],
    currentSubId: null,
    currentEndpoint: null,
  };

  const loadSeen = () => {
    try {
      const v = JSON.parse(localStorage.getItem(notificationStorageKey) || '[]');
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  };
  const keySet = () => state.preferences?.deviceNotices === true;

  async function refreshStatus(shouldRender = false) {
    if (!pushApiSupported()) return;
    try {
      const res = await fetch('/api/v1/me/push/status', { credentials: 'include' });
      if (!res.ok) return;
      const json = await res.json();
      const reg = await navigator.serviceWorker.getRegistration();
      const existing = reg?.pushManager ? await reg.pushManager.getSubscription().catch(() => null) : null;
      const currentEndpoint = existing?.endpoint || null;
      const subs = Array.isArray(json.subscriptions) ? json.subscriptions : [];
      const currentMatch = currentEndpoint ? subs.find((s) => s.endpoint === currentEndpoint) : null;
      pushStatus = {
        configured: Boolean(json.configured),
        vapidPublicKey: json.vapidPublicKey || null,
        subscriptions: subs,
        currentSubId: currentMatch?.id || null,
        currentEndpoint,
      };
      statusLoaded = true;
      if (shouldRender) render();
    } catch {
      // Offline or local dev without auth: keep graceful local behavior.
    }
  }

  async function ensureRemoteSubscription() {
    if (!pushApiSupported() || !pushStatus.configured || !pushStatus.vapidPublicKey) return false;
    const reg = await navigator.serviceWorker.ready;
    if (!reg?.pushManager) return false;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(pushStatus.vapidPublicKey),
      });
    }
    const jsonSub = sub.toJSON();
    const res = await fetch('/api/v1/me/push/subscriptions', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        endpoint: jsonSub.endpoint,
        keys: jsonSub.keys,
        timezone: getBrowserTimezone(),
      }),
    });
    if (!res.ok) return false;
    await refreshStatus(false);
    return true;
  }

  const view = () => {
    if (!statusLoaded && pushApiSupported()) {
      void refreshStatus(true);
    }
    if (!supported()) {
      const iosTip = isIosSafariNotStandalone()
        ? '<p class="meta">No iPhone, adicione o MyFitPenPal à Tela de Início pelo Safari (Compartilhar e depois Adicionar à Tela de Início) para receber alertas mesmo com o app fechado.</p>'
        : meta('Alertas no aparelho indisponíveis neste navegador. A agenda continua funcionando aqui.');
      return '<div class="mfp-card"><h2>Alertas no celular</h2>' + iosTip + '</div>';
    }
    const permission = Notification.permission;
    const activeSubCount = pushStatus.subscriptions.filter((s) => s.active !== false).length;
    const remoteConnected = Boolean(pushStatus.currentEndpoint && activeSubCount > 0);
    const enabled = (keySet() || remoteConnected) && permission === 'granted';
    const quietEnabled = state.preferences?.quietHoursEnabled === true;
    const showPreview = state.preferences?.showPushPreview === true;

    let subtitle = 'Desativadas. Seus lembretes seguem salvos aqui no aplicativo.';
    if (permission === 'denied') {
      subtitle = 'Permissão bloqueada no navegador. Libere nas configurações do aparelho.';
    } else if (enabled && remoteConnected) {
      subtitle = `Ativas em segundo plano (${activeSubCount} ${activeSubCount === 1 ? 'aparelho conectado' : 'aparelhos conectados'}).`;
    } else if (enabled) {
      subtitle = 'Ativas enquanto o aplicativo está aberto.';
    }

    const iosHint = isIosSafariNotStandalone()
      ? '<p class="meta">No iPhone, instale o app na Tela de Início para receber avisos com a tela bloqueada.</p>'
      : '';

    const prefsHtml = enabled
      ? `<div class="push-prefs">
          <label class="workout-switch"><input type="checkbox" name="push-quiet-hours" ${quietEnabled ? 'checked' : ''}> Modo silêncio (22:00 às 07:00)</label>
          <label class="workout-switch"><input type="checkbox" name="push-show-preview" ${showPreview ? 'checked' : ''}> Mostrar título do lembrete na tela bloqueada (aplicações seguem discretas)</label>
        </div>`
      : '';

    const actionsHtml =
      '<div class="push-actions">' +
      btn('routine-device-notifications', enabled ? 'Desativar alertas' : 'Ativar alertas', '', enabled ? 'secondary' : 'primary') +
      (enabled && remoteConnected ? btn('routine-test-push', 'Enviar alerta de teste', '', 'secondary') : '') +
      '</div>';

    return (
      '<div class="mfp-card push-card"><h2>Alertas no celular</h2>' +
      meta(subtitle) +
      iosHint +
      prefsHtml +
      actionsHtml +
      '</div>'
    );
  };

  async function toggle() {
    if (busy || !supported()) return;
    busy = true;
    try {
      const enabled = (keySet() || Boolean(pushStatus.currentEndpoint)) && Notification.permission === 'granted';
      if (enabled) {
        try {
          const reg = await navigator.serviceWorker.getRegistration();
          const sub = reg?.pushManager ? await reg.pushManager.getSubscription() : null;
          if (pushStatus.currentSubId) {
            await fetch(`/api/v1/me/push/subscriptions/${encodeURIComponent(pushStatus.currentSubId)}`, {
              method: 'DELETE',
              credentials: 'include',
            }).catch(() => {});
          }
          if (sub) await sub.unsubscribe().catch(() => {});
          pushStatus.currentSubId = null;
          pushStatus.currentEndpoint = null;
          pushStatus.subscriptions = pushStatus.subscriptions.filter((s) => s.endpoint !== sub?.endpoint);
        } catch {}
        if (commit({ preferences: { ...state.preferences, deviceNotices: false } })) {
          render();
          toast('Alertas desativados neste aparelho.');
        }
        return;
      }

      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        toast('Permissão não concedida. Use os avisos dentro do aplicativo.');
        return;
      }

      if (!statusLoaded) await refreshStatus(false);
      const pushConnected = await ensureRemoteSubscription().catch(() => false);
      if (commit({ preferences: { ...state.preferences, deviceNotices: true } })) {
        render();
        toast(
          pushConnected
            ? 'Alertas ativados em segundo plano!'
            : 'Alertas ativados neste aparelho.',
        );
      }
    } catch {
      toast('Não foi possível ativar os alertas neste navegador.');
    } finally {
      busy = false;
      tick();
    }
  }

  async function sendTest() {
    if (busy) return;
    busy = true;
    try {
      const res = await fetch('/api/v1/me/push/test', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      if (!res.ok) {
        toast('Não foi possível enviar o alerta de teste agora.');
        return;
      }
      const json = await res.json();
      if (json.sent > 0) {
        toast('Alerta de teste enviado! Confira sua barra de notificações.');
      } else {
        toast('Nenhum aparelho aceitou o envio. Reative os alertas.');
        await refreshStatus(true);
      }
    } catch {
      toast('Sem conexão para enviar o alerta de teste.');
    } finally {
      busy = false;
    }
  }

  function handlePrefChange(el) {
    if (el.name === 'push-quiet-hours') {
      commit({
        preferences: {
          ...state.preferences,
          quietHoursEnabled: el.checked,
          quietStart: state.preferences?.quietStart || '22:00',
          quietEnd: state.preferences?.quietEnd || '07:00',
        },
      });
      toast(el.checked ? 'Modo silêncio ativado (22:00 às 07:00).' : 'Modo silêncio desativado.');
      return true;
    }
    if (el.name === 'push-show-preview') {
      commit({
        preferences: { ...state.preferences, showPushPreview: el.checked },
      });
      toast(el.checked ? 'Título dos lembretes visível na tela bloqueada.' : 'Prévia discreta ativada.');
      return true;
    }
    return false;
  }

  let ticking = false;
  async function tick() {
    if (ticking || busy || !supported() || !keySet() || Notification.permission !== 'granted') return;
    ticking = true;
    const notify = async () => {
      const reg = await navigator.serviceWorker.getRegistration();
      if (!reg?.active || !keySet()) return;
      const seen = loadSeen();
      const due = unreadDue(agenda().due, seen);
      if (!due.length) return;
      // Avoid duplicate local toast if remote push is already connected on this device
      if (pushStatus.currentEndpoint) return;
      try {
        await reg.showNotification('MyFitPenPal', {
          body: 'Você tem itens pendentes na sua rotina. Toque para consultar.',
          icon: '/icons/icon-192.png',
          tag: 'myfitpenpal-routine',
          data: { route: 'notifications' },
        });
        localStorage.setItem(
          notificationStorageKey,
          JSON.stringify([...new Set([...seen, ...due.map(notificationKey)])].slice(-2000)),
        );
      } catch {}
    };
    try {
      if (navigator.locks) {
        await navigator.locks.request('mfp-notifications', { ifAvailable: true }, (lock) =>
          lock ? notify() : undefined,
        );
      } else {
        await notify();
      }
    } catch {} finally {
      ticking = false;
    }
  }

  return { view, toggle, sendTest, handlePrefChange, tick, refreshStatus, ensureRemoteSubscription };
}
