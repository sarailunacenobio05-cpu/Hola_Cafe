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
  const isFlushingRef = useRef<boolean>(false);
  const localMutationSeqRef = useRef<number>(0);
  const hasHydratedFromServerRef = useRef<boolean>(false);
  const pendingSyncChangesRef = useRef<Record<string, string>>({});
  const lastSyncedValuesRef = useRef<Record<string, string>>({});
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
      const serialized = typeof valor === 'string' ? valor : JSON.stringify(valor);
      // Evita reenviar al servidor el mismo estado que acabamos de recibir o enviar (eco)
      if (lastSyncedValuesRef.current[clave] === serialized) {
        return;
      }

      lastSyncedValuesRef.current[clave] = serialized;
      localMutationSeqRef.current += 1;
      pendingSyncChangesRef.current[clave] = serialized;

      if (syncFlushTimerRef.current) clearTimeout(syncFlushTimerRef.current);
      syncFlushTimerRef.current = setTimeout(async () => {
        const batch = { ...pendingSyncChangesRef.current };
        pendingSyncChangesRef.current = {};
        if (Object.keys(batch).length === 0 || !authService.getToken()) return;
        isFlushingRef.current = true;
        try {
          const data = await syncService.enviarCambios(batch);
          if (typeof data?.maxVersion === 'number' && data.maxVersion > syncVersionRef.current) {
            syncVersionRef.current = data.maxVersion;
          }
        } catch {
          // Si falló la red, re-encolar para no perder el cambio local
          Object.entries(batch).forEach(([k, v]) => {
            if (!(k in pendingSyncChangesRef.current)) {
              pendingSyncChangesRef.current[k] = v;
            }
          });
        } finally {
          isFlushingRef.current = false;
        }
      }, POLLING_INTERVALS.SYNC_DEBOUNCE_MS);
    } catch {}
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
      lastSyncedValuesRef.current = {};
      return;
    }

    let activo = true;

    const consultarSync = async (inicial: boolean) => {
      if (!activo || !authService.getToken()) return;
      if (
        !inicial &&
        (isFlushingRef.current || Object.keys(pendingSyncChangesRef.current).length > 0)
      ) {
        return;
      }

      const seqAtStart = localMutationSeqRef.current;
      try {
        const since = inicial ? 0 : syncVersionRef.current;
        const data = await syncService.obtenerCambios(since);
        if (!activo) return;

        // Descarta respuestas obsoletas si hubo una mutación local mientras el GET estaba en vuelo
        if (
          !inicial &&
          (seqAtStart !== localMutationSeqRef.current ||
            isFlushingRef.current ||
            Object.keys(pendingSyncChangesRef.current).length > 0)
        ) {
          return;
        }

        if (data?.cambios && Object.keys(data.cambios).length > 0) {
          Object.entries(data.cambios).forEach(([k, v]) => {
            lastSyncedValuesRef.current[k] = v;
          });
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
      } catch {} finally {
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
