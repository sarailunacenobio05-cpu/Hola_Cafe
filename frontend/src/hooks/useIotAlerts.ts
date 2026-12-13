import { useEffect, useRef, useState } from 'react';
import { CocinaTicket, IoTDevice, TableInfo, User } from '../types';
import { POLLING_INTERVALS, STORAGE_KEYS, SYNC_KEYS, TABLE_STATUS } from '../constants';
import { AlertaBarra, BarAlert, BotonIoT, esAlertaParaMesero } from '../models';
import { authService, mesaService, storageService } from '../services';
import {
  showIotButtonToast,
  showKitchenAlertToast,
  showToast,
} from '../utils/alerts';
import { formatMesaLabel, formatTimeShort } from '../utils/formatters';

interface UseIotAlertsOptions {
  currentUser: User | null;
  tablesRef: React.MutableRefObject<TableInfo[]>;
  cocinaTicketsRef: React.MutableRefObject<CocinaTicket[]>;
  setTables: React.Dispatch<React.SetStateAction<TableInfo[]>>;
  setCocinaTickets: React.Dispatch<React.SetStateAction<CocinaTicket[]>>;
  setIotDevices: React.Dispatch<React.SetStateAction<IoTDevice[]>>;
  encolarCambioSync: (clave: string, valor: unknown) => void;
}

export function useIotAlerts({
  currentUser,
  cocinaTicketsRef,
  setTables,
  setCocinaTickets,
  setIotDevices,
  encolarCambioSync,
}: UseIotAlertsOptions) {
  const [barAlerts, setBarAlerts] = useState<BarAlert[]>(() => {
    const parsed = storageService.getJson<BarAlert[]>(STORAGE_KEYS.BAR_ALERTS, []);
    return Array.isArray(parsed) ? parsed : [];
  });

  const [mesasAtendidas, setMesasAtendidas] = useState<Record<string, boolean>>(() => {
    const parsed = storageService.getJson<Record<string, boolean>>(
      STORAGE_KEYS.MESAS_ATENDIDAS,
      {},
    );
    return parsed && typeof parsed === 'object' ? parsed : {};
  });

  const notifiedAlertIdsRef = useRef<Set<string>>(new Set());
  const lastToastFechaByAlertIdRef = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    storageService.setJson(STORAGE_KEYS.BAR_ALERTS, barAlerts);
    encolarCambioSync(SYNC_KEYS.BAR_ALERTS, barAlerts);
  }, [barAlerts, encolarCambioSync]);

  useEffect(() => {
    storageService.setJson(STORAGE_KEYS.MESAS_ATENDIDAS, mesasAtendidas);
    encolarCambioSync(SYNC_KEYS.MESAS_ATENDIDAS, mesasAtendidas);
  }, [mesasAtendidas, encolarCambioSync]);

  useEffect(() => {
    if (!currentUser || !authService.getToken()) return;
    if (currentUser.role !== 'Administrador' && currentUser.role !== 'Mesero') return;

    let activo = true;

    const sincronizarIoT = async () => {
      try {
        const [rawAlertas, botones] = await Promise.all([
          mesaService.listarAlertasRaw(),
          mesaService.listarBotones(),
        ]);

        if (!activo) return;

        setIotDevices((prev) =>
          JSON.stringify(prev) === JSON.stringify(botones) ? prev : (botones as IoTDevice[]),
        );

        const nuevasAlertas: BarAlert[] = [];
        const toastAlertas: BarAlert[] = [];
        const mesasConAlerta = new Set<string>();
        const horasPorAlerta = new Map<string, string>();

        rawAlertas.forEach((dto) => {
          const alertaObj = AlertaBarra.fromBackendAlerta(dto);
          if (!alertaObj) return;

          const fechaKey = dto.fecha ? String(dto.fecha) : '';
          horasPorAlerta.set(alertaObj.id, alertaObj.time);

          if (!notifiedAlertIdsRef.current.has(alertaObj.id)) {
            notifiedAlertIdsRef.current.add(alertaObj.id);
            if (fechaKey) lastToastFechaByAlertIdRef.current.set(alertaObj.id, fechaKey);
            mesasConAlerta.add(alertaObj.tableId);
            nuevasAlertas.push(alertaObj);
            toastAlertas.push(alertaObj);
          } else if (fechaKey && lastToastFechaByAlertIdRef.current.get(alertaObj.id) !== fechaKey) {
            lastToastFechaByAlertIdRef.current.set(alertaObj.id, fechaKey);
            mesasConAlerta.add(alertaObj.tableId);
            nuevasAlertas.push(alertaObj);
            toastAlertas.push(alertaObj);
          }
        });

        if (nuevasAlertas.length > 0) {
          setBarAlerts((prev) => {
            const idsExistentes = new Set(prev.map((x) => x.id));
            const filtradas = nuevasAlertas.filter((n) => !idsExistentes.has(n.id));
            return filtradas.length > 0 ? [...filtradas, ...prev] : prev;
          });

          setMesasAtendidas((prev) => {
            const next = { ...prev };
            mesasConAlerta.forEach((tid) => {
              next[tid] = false;
            });
            return next;
          });

          setTables((prev) =>
            prev.map((t) =>
              mesasConAlerta.has(t.id)
                ? { ...t, hasAlert: true, alertType: 'Llamada de cliente' }
                : t,
            ),
          );
        }

        if (toastAlertas.length > 0 && currentUser.role === 'Mesero') {
          showIotButtonToast(toastAlertas[0].tableId, toastAlertas[0].message);
        }

        const idsActivosEnBd = new Set(
          rawAlertas.filter((a) => a.estado).map((a) => `db-al-${a.id}`),
        );
        setBarAlerts((prev) => {
          let cambio = false;
          const next = prev
            .filter((a) => {
              const mantener = !a.id.startsWith('db-al-') || idsActivosEnBd.has(a.id);
              if (!mantener) cambio = true;
              return mantener;
            })
            .map((a) => {
              const nuevaHora = horasPorAlerta.get(a.id);
              if (nuevaHora && a.time !== nuevaHora) {
                cambio = true;
                return { ...a, time: nuevaHora };
              }
              return a;
            });
          return cambio ? next : prev;
        });
      } catch {
        // Silenciar errores transitorios de red en polling
      }
    };

    sincronizarIoT();
    const intervalId = window.setInterval(sincronizarIoT, POLLING_INTERVALS.IOT_POLL_MS);
    return () => {
      activo = false;
      window.clearInterval(intervalId);
    };
  }, [currentUser, setIotDevices, setTables]);

  useEffect(() => {
    if (!currentUser || (currentUser.role !== 'Mesero' && currentUser.role !== 'Administrador')) {
      return;
    }

    const alertasCocinaParaMi = barAlerts.filter(
      (a) =>
        (a.tipo === 'cocina' || a.tipo === 'cocina-cancelacion') &&
        esAlertaParaMesero(a, currentUser) &&
        !notifiedAlertIdsRef.current.has(a.id),
    );

    if (alertasCocinaParaMi.length === 0) return;

    alertasCocinaParaMi.forEach((a) => notifiedAlertIdsRef.current.add(a.id));
    const reciente = alertasCocinaParaMi[0];
    if (reciente.tipo === 'cocina-cancelacion' || reciente.tipo === 'cocina') {
      showKitchenAlertToast(reciente.tipo, reciente.tableId, reciente.message);
    }
  }, [barAlerts, currentUser]);

  const activarAlertaBarra = (tableId: string, message: string) => {
    const newAlert: BarAlert = {
      id: `al-${Date.now()}`,
      tableId,
      message,
      time: formatTimeShort(),
    };
    setBarAlerts((prev) => [newAlert, ...prev]);
    setMesasAtendidas((prev) => ({ ...prev, [tableId]: false }));

    setTables((prev) =>
      prev.map((t) =>
        t.id === tableId ? { ...t, hasAlert: true, alertType: 'Llamada de cliente' } : t,
      ),
    );

    showToast({
      icon: 'warning',
      title: `${formatMesaLabel(tableId)} presionó el botón`,
      text: message,
      timer: 3500,
      background: '#FFF5F5',
    });
  };

  const atenderAlertasBackendPorMesa = (tableId: string, excludingId?: string) => {
    if (!authService.getToken()) return;
    barAlerts
      .filter((a) => a.tableId === tableId && a.dbId && a.id !== excludingId)
      .forEach((a) => {
        if (a.dbId) mesaService.atenderAlerta(a.dbId).catch(() => {});
      });
  };

  const descartarAlertaBarra = (id: string) => {
    const alerta = barAlerts.find((a) => a.id === id);
    if (!alerta) {
      setBarAlerts((prev) => prev.filter((a) => a.id !== id));
      return;
    }

    if (authService.getToken()) {
      if (alerta.dbId) {
        mesaService.atenderAlerta(alerta.dbId).catch(() => {});
      }
      atenderAlertasBackendPorMesa(alerta.tableId, id);
    }

    const esEntregaCocina = alerta.tipo === 'cocina';
    setMesasAtendidas((prev) => ({ ...prev, [alerta.tableId]: true }));
    setTables((prev) =>
      prev.map((t) =>
        t.id === alerta.tableId
          ? {
              ...t,
              hasAlert: false,
              alertType: undefined,
              status: t.status === TABLE_STATUS.ATENDIDO ? TABLE_STATUS.EN_CONSUMO : t.status,
              currentOrder:
                esEntregaCocina && t.currentOrder
                  ? {
                      ...t.currentOrder,
                      items: t.currentOrder.items.map((i) =>
                        i.enviadoACocina ? { ...i, entregado: true } : i,
                      ),
                    }
                  : t.currentOrder,
            }
          : t,
      ),
    );

    if (esEntregaCocina) {
      setCocinaTickets((prev) =>
        prev.map((k) =>
          k.tableId === alerta.tableId && k.status === 'Listas'
            ? { ...k, status: 'Entregadas' }
            : k,
        ),
      );
    }

    const esBoton = !alerta.tipo || alerta.tipo === 'boton';
    setBarAlerts((prev) =>
      prev.filter((a) => {
        if (a.id === id) return false;
        if (esBoton && a.tableId === alerta.tableId && (!a.tipo || a.tipo === 'boton')) {
          return false;
        }
        return true;
      }),
    );
  };

  const marcarMesaAtendida = (tableId: string) => {
    atenderAlertasBackendPorMesa(tableId);

    const tienePedidoListo =
      barAlerts.some((a) => a.tableId === tableId && a.tipo === 'cocina') ||
      cocinaTicketsRef.current.some((k) => k.tableId === tableId && k.status === 'Listas');

    setMesasAtendidas((prev) => ({ ...prev, [tableId]: true }));
    setBarAlerts((prev) => prev.filter((a) => a.tableId !== tableId));
    setTables((prev) =>
      prev.map((t) =>
        t.id === tableId
          ? {
              ...t,
              hasAlert: false,
              alertType: undefined,
              status: t.status === TABLE_STATUS.ATENDIDO ? TABLE_STATUS.EN_CONSUMO : t.status,
              currentOrder:
                tienePedidoListo && t.currentOrder
                  ? {
                      ...t.currentOrder,
                      items: t.currentOrder.items.map((i) =>
                        i.enviadoACocina ? { ...i, entregado: true } : i,
                      ),
                    }
                  : t.currentOrder,
            }
          : t,
      ),
    );

    setCocinaTickets((prev) =>
      prev.map((k) =>
        k.tableId === tableId && k.status === 'Listas' ? { ...k, status: 'Entregadas' } : k,
      ),
    );

    showToast({
      icon: 'success',
      title: `${formatMesaLabel(tableId)} atendida`,
      timer: 2200,
    });
  };

  return {
    barAlerts,
    setBarAlerts,
    mesasAtendidas,
    setMesasAtendidas,
    activarAlertaBarra,
    descartarAlertaBarra,
    marcarMesaAtendida,
  };
}
