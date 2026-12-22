import { useCallback, useEffect, useRef } from 'react';
import { User } from '../types';
import { POLLING_INTERVALS, SYNC_KEYS } from '../constants';
import { authService, syncService } from '../services';

const OFFLINE_RETRY_MS = 3000;
const IMMEDIATE_FLUSH_MS = 20;
const COCINA_SYNC_KEYS: string[] = [
  SYNC_KEYS.COCINA_TICKETS,
  SYNC_KEYS.TABLES,
  SYNC_KEYS.BAR_ALERTS,
  SYNC_KEYS.MESAS_ATENDIDAS,
  SYNC_KEYS.BITACORA_EVENTOS,
];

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
  const isFlushingRef = useRef<boolean>(false);
  const isPullingRef = useRef<boolean>(false);
  const localMutationSeqRef = useRef<number>(0);
  const hasHydratedFromServerRef = useRef<boolean>(false);
  const pendingSyncChangesRef = useRef<Record<string, string>>({});
  const lastSyncedValuesRef = useRef<Record<string, string>>({});
  const syncFlushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onRemoteSyncRef = useRef(onRemoteSync);
  onRemoteSyncRef.current = onRemoteSync;

  const onStorageSyncRef = useRef(onStorageSync);
  onStorageSyncRef.current = onStorageSync;

  const flushPendingChanges = useCallback(async () => {
    if (isFlushingRef.current || !authService.getToken()) return;
    const batch = { ...pendingSyncChangesRef.current };
    if (Object.keys(batch).length === 0) return;

    pendingSyncChangesRef.current = {};
    isFlushingRef.current = true;
    let huboError = false;
    try {
      const data = await syncService.enviarCambios(batch);
      if (typeof data?.maxVersion === 'number' && data.maxVersion > syncVersionRef.current) {
        syncVersionRef.current = data.maxVersion;
      }
    } catch {
      huboError = true;
      // Si no hay red o cayó el VPS, conserva los cambios y reintenta automáticamente
      Object.entries(batch).forEach(([k, v]) => {
        if (!(k in pendingSyncChangesRef.current)) {
          pendingSyncChangesRef.current[k] = v;
        }
      });
    } finally {
      isFlushingRef.current = false;
      if (huboError && Object.keys(pendingSyncChangesRef.current).length > 0) {
        if (syncFlushTimerRef.current) clearTimeout(syncFlushTimerRef.current);
        syncFlushTimerRef.current = setTimeout(() => {
          flushPendingChanges();
        }, OFFLINE_RETRY_MS);
      }
    }
  }, []);

  const encolarCambioSync = useCallback(
    (clave: string, valor: unknown, inmediato = false) => {
      if (!authService.getToken() || !hasHydratedFromServerRef.current) {
        return;
      }
      try {
        const serialized = typeof valor === 'string' ? valor : JSON.stringify(valor);
        // Evita reenviar al servidor exactamente el mismo estado recibido (eco);
        // pero si una fusión monotónica cambió el resultado respecto al remoto, sí se reenvía para converger.
        if (lastSyncedValuesRef.current[clave] === serialized) {
          return;
        }

        lastSyncedValuesRef.current[clave] = serialized;
        localMutationSeqRef.current += 1;
        pendingSyncChangesRef.current[clave] = serialized;

        if (syncFlushTimerRef.current) clearTimeout(syncFlushTimerRef.current);
        syncFlushTimerRef.current = setTimeout(
          () => {
            flushPendingChanges();
          },
          inmediato ? IMMEDIATE_FLUSH_MS : POLLING_INTERVALS.SYNC_DEBOUNCE_MS,
        );
      } catch {}
    },
    [flushPendingChanges],
  );

  useEffect(() => {
    const handler = (e: StorageEvent) => {
      onStorageSyncRef.current(e);
    };
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }, []);

  useEffect(() => {
    const handleOnline = () => {
      if (Object.keys(pendingSyncChangesRef.current).length > 0) {
        if (syncFlushTimerRef.current) clearTimeout(syncFlushTimerRef.current);
        flushPendingChanges();
      }
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [flushPendingChanges]);

  useEffect(() => {
    if (!currentUser || !authService.getToken()) {
      hasHydratedFromServerRef.current = false;
      syncVersionRef.current = 0;
      lastSyncedValuesRef.current = {};
      return;
    }

    let activo = true;
    const esCocina = currentUser.role === 'Cocinero';
    const syncKeysFiltro = esCocina ? COCINA_SYNC_KEYS : undefined;

    const consultarSync = async (inicial: boolean) => {
      if (!activo || !authService.getToken()) return;
      if (!inicial && esCocina && document.visibilityState === 'hidden') return;
      if (isPullingRef.current) return;
      if (
        !inicial &&
        (isFlushingRef.current || Object.keys(pendingSyncChangesRef.current).length > 0)
      ) {
        return;
      }

      isPullingRef.current = true;
      const seqAtStart = localMutationSeqRef.current;
      try {
        const since = inicial ? 0 : syncVersionRef.current;
        const data = await syncService.obtenerCambios(since, syncKeysFiltro);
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
          onRemoteSyncRef.current(data.cambios);
        }
        if (typeof data?.maxVersion === 'number' && data.maxVersion > syncVersionRef.current) {
          syncVersionRef.current = data.maxVersion;
        }
      } catch {} finally {
        isPullingRef.current = false;
        if (inicial && activo) {
          hasHydratedFromServerRef.current = true;
        }
      }
    };

    const handleVisibilityChange = () => {
      if (esCocina && document.visibilityState === 'visible') {
        consultarSync(false);
      }
    };

    if (esCocina) {
      document.addEventListener('visibilitychange', handleVisibilityChange);
    }

    consultarSync(true);
    const intervalId = window.setInterval(
      () => consultarSync(false),
      POLLING_INTERVALS.SYNC_POLL_MS,
    );
    return () => {
      activo = false;
      window.clearInterval(intervalId);
      if (esCocina) {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      }
    };
  }, [currentUser]);

  return {
    encolarCambioSync,
  };
}
