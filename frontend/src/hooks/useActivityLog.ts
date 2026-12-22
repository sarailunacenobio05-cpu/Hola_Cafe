import { useCallback, useEffect, useState } from 'react';
import { ActivityLogCategory, ActivityLogEntry, User } from '../types';
import { STORAGE_KEYS, SYNC_KEYS } from '../constants';
import { storageService } from '../services';
import { formatTime24h, toLocalDateKey } from '../utils/formatters';

const MAX_LOCAL_LOGS = 300;

export interface RegistrarEventoParams {
  categoria: ActivityLogCategory;
  titulo: string;
  detalle: string;
  mesa?: string;
  folio?: string;
  montoAfectado?: number;
  origen?: 'Mesero' | 'Cocina' | 'Administrador';
  usuario?: string;
}

interface UseActivityLogOptions {
  currentUser: User | null;
  encolarCambioSync: (clave: string, valor: unknown, inmediato?: boolean) => void;
}

export function useActivityLog({ currentUser, encolarCambioSync }: UseActivityLogOptions) {
  const [bitacoraEventos, setBitacoraEventos] = useState<ActivityLogEntry[]>(() => {
    const parsed = storageService.getJson<ActivityLogEntry[]>(STORAGE_KEYS.BITACORA_EVENTOS, []);
    return Array.isArray(parsed) ? parsed : [];
  });

  useEffect(() => {
    storageService.setJson(STORAGE_KEYS.BITACORA_EVENTOS, bitacoraEventos);
    encolarCambioSync(SYNC_KEYS.BITACORA_EVENTOS, bitacoraEventos);
  }, [bitacoraEventos, encolarCambioSync]);

  const registrarEventoBitacora = useCallback(
    (params: RegistrarEventoParams) => {
      const ahora = new Date();
      const origen: ActivityLogEntry['origen'] =
        params.origen ||
        (currentUser?.role === 'Cocinero'
          ? 'Cocina'
          : currentUser?.role === 'Administrador'
            ? 'Administrador'
            : 'Mesero');

      const entrada: ActivityLogEntry = {
        id: `ev-${ahora.getTime()}-${Math.random().toString(36).slice(2, 6)}`,
        fechaClave: toLocalDateKey(ahora),
        fecha: ahora.toLocaleDateString('es-MX', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
        }),
        hora: formatTime24h(ahora),
        timestamp: ahora.getTime(),
        categoria: params.categoria,
        origen,
        usuario: params.usuario || currentUser?.name || origen,
        mesa: params.mesa,
        folio: params.folio,
        titulo: params.titulo,
        detalle: params.detalle,
        montoAfectado:
          typeof params.montoAfectado === 'number'
            ? Number(params.montoAfectado.toFixed(2))
            : undefined,
      };

      setBitacoraEventos((prev) => [entrada, ...prev].slice(0, MAX_LOCAL_LOGS));
    },
    [currentUser],
  );

  return {
    bitacoraEventos,
    setBitacoraEventos,
    registrarEventoBitacora,
  };
}
