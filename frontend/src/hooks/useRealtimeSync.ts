import { useCallback, useEffect, useRef } from 'react';
import { User } from '../types';
import { POLLING_INTERVALS } from '../constants';
import { authService, syncService } from '../services';

interface UseRealtimeSyncOptions {
  currentUser: User | null;
  onRemoteSync: (cambios: Record<string, string>) => void;
  onStorageSync: (event: StorageEvent) => void;
}

export function useRealtimeSync({
  currentUser,
  onRemoteSync,
  onStorageSync,
}: UseRealtimeSyncOptions) {
  const syncVersionRef = useRef<number>(0);
  const isApplyingRemoteSyncRef = useRef<boolean>(false);
  const hasHydratedFromServerRef = useRef<boolean>(false);
  const pendingSyncChangesRef = useRef<Record<string, string>>({});
  const syncFlushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onRemoteSyncRef = useRef(onRemoteSync);
  onRemoteSyncRef.current = onRemoteSync;

  const onStorageSyncRef = useRef(onStorageSync);
  onStorageSyncRef.current = onStorageSync;

  const encolarCambioSync = useCallback((clave: string, valor: unknown) => {
    if (
      !authService.getToken() ||
      !hasHydratedFromServerRef.current ||
      isApplyingRemoteSyncRef.current
    ) {
      return;
    }
    try {
      pendingSyncChangesRef.current[clave] =
        typeof valor === 'string' ? valor : JSON.stringify(valor);
      if (syncFlushTimerRef.current) clearTimeout(syncFlushTimerRef.current);
      syncFlushTimerRef.current = setTimeout(async () => {
        const batch = { ...pendingSyncChangesRef.current };
        pendingSyncChangesRef.current = {};
        if (Object.keys(batch).length === 0 || !authService.getToken()) return;
        try {
          const data = await syncService.enviarCambios(batch);
          if (typeof data?.maxVersion === 'number' && data.maxVersion > syncVersionRef.current) {
            syncVersionRef.current = data.maxVersion;
          }
        } catch { }
      }, POLLING_INTERVALS.SYNC_DEBOUNCE_MS);
    } catch { }
  }, []);

  useEffect(() => {
    const handler = (e: StorageEvent) => {
      onStorageSyncRef.current(e);
    };
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }, []);

  useEffect(() => {
    if (!currentUser || !authService.getToken()) {
      hasHydratedFromServerRef.current = false;
      syncVersionRef.current = 0;
      return;
    }

    let activo = true;

    const consultarSync = async (inicial: boolean) => {
      if (!activo || !authService.getToken()) return;
      if (!inicial && Object.keys(pendingSyncChangesRef.current).length > 0) return;
      try {
        const since = inicial ? 0 : syncVersionRef.current;
        const data = await syncService.obtenerCambios(since);
        if (!activo) return;
        if (data?.cambios && Object.keys(data.cambios).length > 0) {
          isApplyingRemoteSyncRef.current = true;
          try {
            onRemoteSyncRef.current(data.cambios);
          } finally {
            setTimeout(() => {
              isApplyingRemoteSyncRef.current = false;
            }, 0);
          }
        }
        if (typeof data?.maxVersion === 'number' && data.maxVersion > syncVersionRef.current) {
          syncVersionRef.current = data.maxVersion;
        }
      } catch { } finally {
        if (inicial && activo) {
          hasHydratedFromServerRef.current = true;
        }
      }
    };

    consultarSync(true);
    const intervalId = window.setInterval(
      () => consultarSync(false),
      POLLING_INTERVALS.SYNC_POLL_MS,
    );
    return () => {
      activo = false;
      window.clearInterval(intervalId);
    };
  }, [currentUser]);

  return {
    encolarCambioSync,
  };
}
