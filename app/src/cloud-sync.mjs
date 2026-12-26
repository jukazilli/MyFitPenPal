import { hasMeaningfulLocalData, sanitizePersistedState } from './model.mjs';

export const SYNC_OWNER_KEY = 'myfitpenpal:owner';
export const SYNC_REV_KEY = 'myfitpenpal:rev';
export const SYNC_DIRTY_KEY = 'myfitpenpal:dirty';

const DEFAULT_DEBOUNCE_MS = 1200;

/**
 * Offline-first synchronization controller backed by `/api/v1/me/state`.
 * Fails silently to local-only mode when unauthenticated (e.g., local Vite dev).
 */
export function createCloudSync({
  storage,
  fetchImpl = (...args) => fetch(...args),
  getState,
  applyState,
  clearLocalState,
  onStatusChange = () => {},
  onToast = () => {},
  debounceMs = DEFAULT_DEBOUNCE_MS,
}) {
  const status = {
    ready: false,
    authenticated: false,
    syncEnabled: false,
    account: null,
    state: 'local', // 'local' | 'loading' | 'synced' | 'saving' | 'offline' | 'conflict' | 'migration_pending' | 'error'
    revision: 0,
    updatedAt: null,
    serverConflict: null,
    errorMessage: null,
  };

  let debounceTimer = null;
  let inFlight = null;
  let pendingAfterFlight = false;
  let isHydrating = false;

  const emit = () => onStatusChange({ ...status });

  const setStorageItem = (k, v) => {
    try {
      storage.setItem(k, v);
    } catch {
      // Ignore quota/privacy mode failures
    }
  };

  const removeStorageItem = (k) => {
    try {
      storage.removeItem(k);
    } catch {
      // Ignore storage errors
    }
  };

  const getStorageItem = (k) => {
    try {
      return storage.getItem(k);
    } catch {
      return null;
    }
  };

  const clearSyncMeta = () => {
    removeStorageItem(SYNC_OWNER_KEY);
    removeStorageItem(SYNC_REV_KEY);
    removeStorageItem(SYNC_DIRTY_KEY);
  };

  const safeApply = (clean) => {
    isHydrating = true;
    try {
      applyState(clean);
    } finally {
      isHydrating = false;
    }
  };

  const safeClear = () => {
    isHydrating = true;
    try {
      clearLocalState();
    } finally {
      isHydrating = false;
    }
  };

  const cancelTimer = () => {
    if (debounceTimer !== null) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
  };

  async function init() {
    status.state = 'loading';
    status.errorMessage = null;
    emit();

    let meResp;
    try {
      meResp = await fetchImpl('/api/v1/me', {
        method: 'GET',
        credentials: 'same-origin',
        headers: { Accept: 'application/json' },
      });
    } catch {
      status.ready = true;
      status.authenticated = false;
      status.syncEnabled = false;
      status.state = 'local';
      emit();
      return { ...status };
    }

    if (!meResp.ok) {
      status.ready = true;
      status.authenticated = false;
      status.syncEnabled = false;
      status.state = 'local';
      emit();
      return { ...status };
    }

    const meData = await meResp.json();
    const userId = meData?.user?.id;
    if (!userId) {
      status.ready = true;
      status.authenticated = false;
      status.syncEnabled = false;
      status.state = 'local';
      emit();
      return { ...status };
    }

    status.authenticated = true;
    status.syncEnabled = Boolean(meData.syncEnabled);
    status.account = {
      user: meData.user,
      entitlement: meData.entitlement ?? null,
      accountUrl: meData.accountUrl || 'https://account.satortenet.com',
      hubUrl: meData.hubUrl || 'https://satortenet.com',
    };

    // Anti-leak protection: if this browser previously held another user's records, wipe locally first.
    const prevOwner = getStorageItem(SYNC_OWNER_KEY);
    if (prevOwner && prevOwner !== userId) {
      safeClear();
      removeStorageItem(SYNC_REV_KEY);
      removeStorageItem(SYNC_DIRTY_KEY);
    }

    if (!status.syncEnabled) {
      status.ready = true;
      status.state = 'local';
      emit();
      return { ...status };
    }

    const localRev = Number(getStorageItem(SYNC_REV_KEY) || '0');
    const localDirty = getStorageItem(SYNC_DIRTY_KEY) === '1';

    let stateResp;
    try {
      stateResp = await fetchImpl('/api/v1/me/state', {
        method: 'GET',
        credentials: 'same-origin',
        headers: { Accept: 'application/json' },
      });
    } catch {
      status.ready = true;
      status.state = 'offline';
      status.revision = Number.isInteger(localRev) ? localRev : 0;
      emit();
      return { ...status };
    }

    if (!stateResp.ok) {
      status.ready = true;
      status.state = stateResp.status >= 500 ? 'offline' : 'error';
      status.errorMessage = 'Não foi possível verificar seus dados na nuvem agora.';
      emit();
      return { ...status };
    }

    const remote = await stateResp.json();
    status.ready = true;

    if (remote.exists) {
      const serverRev = Number(remote.revision || 0);
      if (prevOwner === userId && localDirty) {
        if (localRev === serverRev) {
          status.revision = serverRev;
          status.updatedAt = remote.updatedAt ?? null;
          status.state = 'saving';
          emit();
          await syncNow();
          return { ...status };
        }
        status.revision = serverRev;
        status.updatedAt = remote.updatedAt ?? null;
        status.serverConflict = remote;
        status.state = 'conflict';
        emit();
        return { ...status };
      }

      safeApply(sanitizePersistedState(remote.state));
      setStorageItem(SYNC_OWNER_KEY, userId);
      setStorageItem(SYNC_REV_KEY, String(serverRev));
      removeStorageItem(SYNC_DIRTY_KEY);
      status.revision = serverRev;
      status.updatedAt = remote.updatedAt ?? null;
      status.serverConflict = null;
      status.state = 'synced';
      emit();
      return { ...status };
    }

    // Remote database has no snapshot yet for this user.
    if (!prevOwner && hasMeaningfulLocalData(getState())) {
      status.revision = 0;
      status.updatedAt = null;
      status.state = 'migration_pending';
      emit();
      return { ...status };
    }

    setStorageItem(SYNC_OWNER_KEY, userId);
    setStorageItem(SYNC_REV_KEY, '0');
    status.revision = 0;
    status.updatedAt = null;
    status.state = 'synced';
    emit();

    if (prevOwner === userId && localDirty) {
      await syncNow();
    }
    return { ...status };
  }

  function notifyLocalMutation() {
    if (isHydrating || !status.authenticated || !status.syncEnabled) {
      return;
    }
    setStorageItem(SYNC_DIRTY_KEY, '1');
    if (status.state === 'migration_pending' || status.state === 'conflict') {
      return;
    }
    cancelTimer();
    debounceTimer = setTimeout(() => {
      debounceTimer = null;
      syncNow();
    }, debounceMs);
  }

  async function syncNow({ force = false } = {}) {
    cancelTimer();
    if (!status.authenticated || !status.syncEnabled) {
      return { ok: false, skipped: true };
    }
    if (!force && (status.state === 'migration_pending' || status.state === 'conflict')) {
      return { ok: false, blocked: status.state };
    }
    if (inFlight) {
      pendingAfterFlight = true;
      return inFlight;
    }

    const expectedRevision = force ? 0 : status.revision;
    const payload = {
      schemaVersion: 1,
      expectedRevision,
      force,
      state: sanitizePersistedState(getState()),
    };

    status.state = 'saving';
    status.errorMessage = null;
    emit();

    inFlight = (async () => {
      try {
        const resp = await fetchImpl('/api/v1/me/state', {
          method: 'PUT',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(payload),
        });

        if (resp.status === 409) {
          let latest = null;
          try {
            const getResp = await fetchImpl('/api/v1/me/state', {
              method: 'GET',
              credentials: 'same-origin',
              headers: { Accept: 'application/json' },
            });
            if (getResp.ok) {
              latest = await getResp.json();
            }
          } catch {
            // Keep null if offline after 409
          }
          status.serverConflict = latest;
          if (latest && Number.isInteger(latest.revision)) {
            status.revision = Number(latest.revision);
            status.updatedAt = latest.updatedAt ?? null;
          }
          status.state = 'conflict';
          emit();
          return { ok: false, conflict: true };
        }

        if (!resp.ok) {
          status.state = resp.status >= 500 ? 'offline' : 'error';
          status.errorMessage =
            resp.status === 413
              ? 'Seus registros excederam o limite de 1 MB para sincronização.'
              : 'Falha ao salvar na nuvem. Mantendo cópia neste aparelho.';
          emit();
          return { ok: false, status: resp.status };
        }

        const data = await resp.json();
        const nextRev = Number(data.revision || status.revision + 1);
        const userId = status.account?.user?.id;
        if (userId) setStorageItem(SYNC_OWNER_KEY, userId);
        setStorageItem(SYNC_REV_KEY, String(nextRev));
        removeStorageItem(SYNC_DIRTY_KEY);
        status.revision = nextRev;
        status.updatedAt = data.updatedAt ?? null;
        status.serverConflict = null;
        status.state = 'synced';
        status.errorMessage = null;
        emit();
        return { ok: true, revision: nextRev };
      } catch {
        status.state = 'offline';
        status.errorMessage = null;
        emit();
        return { ok: false, offline: true };
      } finally {
        inFlight = null;
        if (pendingAfterFlight) {
          pendingAfterFlight = false;
          if (getStorageItem(SYNC_DIRTY_KEY) === '1' && status.state === 'synced') {
            syncNow();
          }
        }
      }
    })();

    return inFlight;
  }

  async function migrateLocalToCloud() {
    if (!status.authenticated || !status.syncEnabled) return { ok: false };
    status.revision = 0;
    status.state = 'saving';
    emit();
    const res = await syncNow({ force: false });
    if (res.ok) {
      onToast('Seus registros foram enviados para sua conta.');
    } else if (res.conflict) {
      onToast('Encontramos dados mais recentes na nuvem. Escolha qual versão manter.');
    } else {
      onToast('Não foi possível enviar agora. Seus dados continuam neste aparelho.');
    }
    return res;
  }

  function discardLocalAndStartFresh() {
    cancelTimer();
    safeClear();
    const userId = status.account?.user?.id;
    if (userId) setStorageItem(SYNC_OWNER_KEY, userId);
    setStorageItem(SYNC_REV_KEY, '0');
    removeStorageItem(SYNC_DIRTY_KEY);
    status.revision = 0;
    status.updatedAt = null;
    status.serverConflict = null;
    status.state = 'synced';
    emit();
    onToast('Iniciado com conta vazia neste aparelho.');
  }

  function acceptCloudVersion() {
    cancelTimer();
    const conflict = status.serverConflict;
    if (!conflict || !conflict.exists) {
      discardLocalAndStartFresh();
      return;
    }
    safeApply(sanitizePersistedState(conflict.state));
    const userId = status.account?.user?.id;
    const serverRev = Number(conflict.revision || 0);
    if (userId) setStorageItem(SYNC_OWNER_KEY, userId);
    setStorageItem(SYNC_REV_KEY, String(serverRev));
    removeStorageItem(SYNC_DIRTY_KEY);
    status.revision = serverRev;
    status.updatedAt = conflict.updatedAt ?? null;
    status.serverConflict = null;
    status.state = 'synced';
    emit();
    onToast('Versão da nuvem aplicada.');
  }

  async function forceLocalVersion() {
    const res = await syncNow({ force: true });
    if (res.ok) {
      onToast('Versão deste aparelho salva na nuvem.');
    } else {
      onToast('Não foi possível salvar agora. Tente novamente quando estiver online.');
    }
    return res;
  }

  async function deleteAllCloudData() {
    cancelTimer();
    const resp = await fetchImpl('/api/v1/me/data', {
      method: 'DELETE',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ confirm: 'EXCLUIR' }),
    });
    if (!resp.ok) {
      throw new Error('Não foi possível excluir os dados na nuvem agora.');
    }
    safeClear();
    const userId = status.account?.user?.id;
    if (userId) setStorageItem(SYNC_OWNER_KEY, userId);
    setStorageItem(SYNC_REV_KEY, '0');
    removeStorageItem(SYNC_DIRTY_KEY);
    status.revision = 0;
    status.updatedAt = null;
    status.serverConflict = null;
    status.state = 'synced';
    emit();
  }

  async function exportCloudData() {
    const resp = await fetchImpl('/api/v1/me/export', {
      method: 'GET',
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
    });
    if (!resp.ok) {
      throw new Error('Falha ao exportar da nuvem.');
    }
    return resp.blob();
  }

  async function logout() {
    cancelTimer();
    if (status.authenticated && status.syncEnabled && getStorageItem(SYNC_DIRTY_KEY) === '1') {
      try {
        await syncNow();
      } catch {
        // Proceed with logout even if offline
      }
    }
    try {
      await fetchImpl('/api/v1/auth/logout', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { Accept: 'application/json' },
      });
    } catch {
      // Clear local session state regardless
    }
    safeClear();
    clearSyncMeta();
    status.authenticated = false;
    status.syncEnabled = false;
    status.account = null;
    status.revision = 0;
    status.updatedAt = null;
    status.serverConflict = null;
    status.state = 'local';
    emit();
  }

  return {
    getSnapshot: () => ({ ...status }),
    init,
    notifyLocalMutation,
    syncNow,
    migrateLocalToCloud,
    discardLocalAndStartFresh,
    acceptCloudVersion,
    forceLocalVersion,
    deleteAllCloudData,
    exportCloudData,
    logout,
    isDirty: () => getStorageItem(SYNC_DIRTY_KEY) === '1',
    clearLocalOnly: () => {
      cancelTimer();
      safeClear();
      removeStorageItem(SYNC_REV_KEY);
      removeStorageItem(SYNC_DIRTY_KEY);
      status.revision = 0;
      status.updatedAt = null;
      status.serverConflict = null;
      emit();
    },
  };
}
