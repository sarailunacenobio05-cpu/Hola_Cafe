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
import { formatMesaLabel, formatTime24h, formatTimeShort } from '../utils/formatters';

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
    return Array.isArray(parsed) ? parsed.filter((a) => !a.id.startsWith('db-al-')) : [];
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
  const pendingDismissDbIdsRef = useRef<Map<number, number>>(new Map());
  const activeDbAlertTablesRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const alertasSincronizables = barAlerts.filter((a) => !a.id.startsWith('db-al-'));
    storageService.setJson(STORAGE_KEYS.BAR_ALERTS, alertasSincronizables);
    encolarCambioSync(SYNC_KEYS.BAR_ALERTS, alertasSincronizables);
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

        const ahora = Date.now();
        pendingDismissDbIdsRef.current.forEach((ts, dbId) => {
          if (ahora - ts > 4000) pendingDismissDbIdsRef.current.delete(dbId);
        });

        const alertasDbActivas: BarAlert[] = [];
        const toastAlertas: BarAlert[] = [];
        const nuevasMesasConAlerta = new Set<string>();
        const mesasConAlertaDb = new Set<string>();
        const idsActivosEnBd = new Set<string>();

        rawAlertas.forEach((dto) => {
          if (!dto.estado) return;
          if (dto.id && pendingDismissDbIdsRef.current.has(dto.id)) return;

          const alertaObj = AlertaBarra.fromBackendAlerta(dto);
          if (!alertaObj) return;

          idsActivosEnBd.add(alertaObj.id);
          mesasConAlertaDb.add(alertaObj.tableId);
          alertasDbActivas.push(alertaObj);

          const fechaKey = dto.fecha ? String(dto.fecha) : '';
          if (!notifiedAlertIdsRef.current.has(alertaObj.id)) {
            notifiedAlertIdsRef.current.add(alertaObj.id);
            if (fechaKey) lastToastFechaByAlertIdRef.current.set(alertaObj.id, fechaKey);
            nuevasMesasConAlerta.add(alertaObj.tableId);
            toastAlertas.push(alertaObj);
          } else if (fechaKey && lastToastFechaByAlertIdRef.current.get(alertaObj.id) !== fechaKey) {
            lastToastFechaByAlertIdRef.current.set(alertaObj.id, fechaKey);
            nuevasMesasConAlerta.add(alertaObj.tableId);
            toastAlertas.push(alertaObj);
          }
        });

        // Limpiar refs de alertas que ya no están activas en BD para que futuras presiones notifiquen bien
        Array.from(notifiedAlertIdsRef.current).forEach((id) => {
          if (id.startsWith('db-al-') && !idsActivosEnBd.has(id)) {
            notifiedAlertIdsRef.current.delete(id);
            lastToastFechaByAlertIdRef.current.delete(id);
          }
        });

        activeDbAlertTablesRef.current = mesasConAlertaDb;

        if (nuevasMesasConAlerta.size > 0) {
          setMesasAtendidas((prev) => {
            const next = { ...prev };
            nuevasMesasConAlerta.forEach((tid) => {
              next[tid] = false;
            });
            return next;
          });
        }

        setBarAlerts((prev) => {
          const noDb = prev.filter((a) => !a.id.startsWith('db-al-'));
          const next = [...alertasDbActivas, ...noDb];
          return JSON.stringify(prev) === JSON.stringify(next) ? prev : next;
        });

        setTables((prev) => {
          let cambio = false;
          const next = prev.map((t) => {
            if (mesasConAlertaDb.has(t.id)) {
              if (!t.hasAlert || t.alertType !== 'Llamada de cliente') {
                cambio = true;
                return { ...t, hasAlert: true, alertType: 'Llamada de cliente' as const };
              }
              return t;
            }
            if (t.hasAlert && t.alertType === 'Llamada de cliente') {
              cambio = true;
              return { ...t, hasAlert: false, alertType: undefined };
            }
            return t;
          });
          return cambio ? next : prev;
        });

        if (toastAlertas.length > 0 && currentUser.role === 'Mesero') {
          showIotButtonToast(toastAlertas[0].tableId, toastAlertas[0].message);
        }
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
    if (!currentUser || currentUser.role !== 'Mesero') {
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

  const marcarDbIdAtendido = (dbId: number) => {
    pendingDismissDbIdsRef.current.set(dbId, Date.now());
    const alertKey = `db-al-${dbId}`;
    notifiedAlertIdsRef.current.delete(alertKey);
    lastToastFechaByAlertIdRef.current.delete(alertKey);
    mesaService
      .atenderAlerta(dbId)
      .catch(() => {})
      .finally(() => {
        pendingDismissDbIdsRef.current.delete(dbId);
      });
  };

  const atenderAlertasBackendPorMesa = (tableId: string, excludingId?: string) => {
    if (!authService.getToken()) return;
    barAlerts
      .filter((a) => a.tableId === tableId && a.dbId && a.id !== excludingId)
      .forEach((a) => {
        if (a.dbId) marcarDbIdAtendido(a.dbId);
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
        marcarDbIdAtendido(alerta.dbId);
      }
      atenderAlertasBackendPorMesa(alerta.tableId, id);
    }
    activeDbAlertTablesRef.current.delete(alerta.tableId);

    const esEntregaCocina = alerta.tipo === 'cocina';
    const ticketsMesa = cocinaTicketsRef.current.filter(
      (k) => k.tableId === alerta.tableId && k.status !== 'Entregadas',
    );
    const quedanEnPreparacion = ticketsMesa.some((k) => k.status !== 'Listas');

    setMesasAtendidas((prev) => ({ ...prev, [alerta.tableId]: true }));
    setTables((prev) =>
      prev.map((t) => {
        if (t.id !== alerta.tableId) return t;
        const tieneItemsListos = Boolean(
          t.currentOrder?.items.some((i) => i.listoEnCocina && !i.entregado),
        );
        const updatedItems =
          esEntregaCocina && t.currentOrder
            ? t.currentOrder.items.map((i) => {
                if (!i.enviadoACocina || i.entregado) return i;
                if (tieneItemsListos) {
                  return i.listoEnCocina ? { ...i, entregado: true, listoEnCocina: false } : i;
                }
                if (!quedanEnPreparacion) {
                  return { ...i, entregado: true, listoEnCocina: false };
                }
                return i;
              })
            : t.currentOrder?.items;
        return {
          ...t,
          hasAlert: false,
          alertType: undefined,
          status:
            t.status === TABLE_STATUS.ATENDIDO
              ? quedanEnPreparacion
                ? TABLE_STATUS.EN_PREPARACION
                : TABLE_STATUS.EN_CONSUMO
              : t.status,
          currentOrder:
            t.currentOrder && updatedItems ? { ...t.currentOrder, items: updatedItems } : t.currentOrder,
        };
      }),
    );

    if (esEntregaCocina) {
      setCocinaTickets((prev) =>
        prev.map((k) => {
          if (k.tableId !== alerta.tableId || k.status === 'Entregadas') return k;
          if (k.status === 'Listas') {
            return {
              ...k,
              status: 'Entregadas',
              closedAt: k.closedAt || formatTime24h(),
              items: k.items.map((it) => ({ ...it, completed: true, delivered: true })),
            };
          }
          return {
            ...k,
            items: k.items.map((it) => (it.completed ? { ...it, delivered: true } : it)),
          };
        }),
      );
    }

    const esBoton = !alerta.tipo || alerta.tipo === 'boton';
    setBarAlerts((prev) =>
      prev.filter((a) => {
        if (a.id === id) return false;
        if (esEntregaCocina && a.tableId === alerta.tableId && a.tipo === 'cocina') {
          return false;
        }
        if (esBoton && a.tableId === alerta.tableId && (!a.tipo || a.tipo === 'boton')) {
          return false;
        }
        return true;
      }),
    );
  };

  const marcarMesaAtendida = (tableId: string) => {
    atenderAlertasBackendPorMesa(tableId);
    activeDbAlertTablesRef.current.delete(tableId);

    const tienePedidoListo =
      barAlerts.some((a) => a.tableId === tableId && a.tipo === 'cocina') ||
      cocinaTicketsRef.current.some(
        (k) => k.tableId === tableId && (k.status === 'Listas' || k.items.some((i) => i.completed && !i.delivered)),
      );
    const quedanEnPreparacion = cocinaTicketsRef.current.some(
      (k) => k.tableId === tableId && k.status !== 'Entregadas' && k.status !== 'Listas',
    );

    setMesasAtendidas((prev) => ({ ...prev, [tableId]: true }));
    setBarAlerts((prev) => prev.filter((a) => a.tableId !== tableId));
    setTables((prev) =>
      prev.map((t) => {
        if (t.id !== tableId) return t;
        const tieneItemsListos = Boolean(
          t.currentOrder?.items.some((i) => i.listoEnCocina && !i.entregado),
        );
        const updatedItems =
          tienePedidoListo && t.currentOrder
            ? t.currentOrder.items.map((i) => {
                if (!i.enviadoACocina || i.entregado) return i;
                if (tieneItemsListos) {
                  return i.listoEnCocina ? { ...i, entregado: true, listoEnCocina: false } : i;
                }
                if (!quedanEnPreparacion) {
                  return { ...i, entregado: true, listoEnCocina: false };
                }
                return i;
              })
            : t.currentOrder?.items;
        return {
          ...t,
          hasAlert: false,
          alertType: undefined,
          status:
            t.status === TABLE_STATUS.ATENDIDO
              ? quedanEnPreparacion
                ? TABLE_STATUS.EN_PREPARACION
                : TABLE_STATUS.EN_CONSUMO
              : t.status,
          currentOrder:
            t.currentOrder && updatedItems ? { ...t.currentOrder, items: updatedItems } : t.currentOrder,
        };
      }),
    );

    setCocinaTickets((prev) =>
      prev.map((k) => {
        if (k.tableId !== tableId || k.status === 'Entregadas') return k;
        if (k.status === 'Listas') {
          return {
            ...k,
            status: 'Entregadas',
            closedAt: k.closedAt || formatTime24h(),
            items: k.items.map((it) => ({ ...it, completed: true, delivered: true })),
          };
        }
        return {
          ...k,
          items: k.items.map((it) => (it.completed ? { ...it, delivered: true } : it)),
        };
      }),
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
    activeDbAlertTablesRef,
    activarAlertaBarra,
    descartarAlertaBarra,
    marcarMesaAtendida,
  };
}
