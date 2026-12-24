import { useEffect, useState } from 'react';
import { CashClosingRecord, MenuItem, TableInfo, User } from '../types';
import { INITIAL_CASH_CLOSINGS, INITIAL_IOT_DEVICES } from '../data/mockData';
import { BATTERY_THRESHOLDS, STORAGE_KEYS, SYNC_KEYS, TABLE_STATUS } from '../constants';
import {
  AdminNotificacion,
  BarAlert,
  CorteCajaItem,
  DetalleOrden,
  FolioSequencer,
  getMontoParaCorte,
  Orden,
  TicketRegistrado,
} from '../models';
import { comandaService, corteCajaService, storageService } from '../services';
import {
  formatDecimal,
  formatMesaLabel,
  formatMXN,
  formatTime24h,
  formatTimeShort,
  toLocalDateKey,
} from '../utils/formatters';
import type { RegistrarEventoParams } from './useActivityLog';

interface UseBillingAndCashOptions {
  currentUser: User | null;
  tables: TableInfo[];
  menuItems: MenuItem[];
  setTables: React.Dispatch<React.SetStateAction<TableInfo[]>>;
  setBarAlerts: React.Dispatch<React.SetStateAction<BarAlert[]>>;
  setCocinaTickets: React.Dispatch<React.SetStateAction<any[]>>;
  encolarCambioSync: (clave: string, valor: unknown, inmediato?: boolean) => void;
  cerrarCobroModal: () => void;
  registrarEventoBitacora?: (params: RegistrarEventoParams) => void;
}

export function useBillingAndCash({
  currentUser,
  tables,
  menuItems,
  setTables,
  setBarAlerts,
  setCocinaTickets,
  encolarCambioSync,
  cerrarCobroModal,
  registrarEventoBitacora,
}: UseBillingAndCashOptions) {
  const [cashClosings, setCashClosings] = useState<CashClosingRecord[]>(INITIAL_CASH_CLOSINGS);

  const [cortesCaja, setCortesCaja] = useState<CorteCajaItem[]>(() => {
    const parsed = storageService.getJson<CorteCajaItem[]>(STORAGE_KEYS.CORTES_CAJA, []);
    return Array.isArray(parsed) ? parsed : [];
  });

  const [ticketsRegistrados, setTicketsRegistrados] = useState<TicketRegistrado[]>(() => {
    const parsed = storageService.getJson<TicketRegistrado[]>(
      STORAGE_KEYS.TICKETS_REGISTRADOS,
      [],
    );
    return Array.isArray(parsed) ? FolioSequencer.normalizarSecuenciaTickets(parsed) : [];
  });

  useEffect(() => {
    storageService.setJson(STORAGE_KEYS.CORTES_CAJA, cortesCaja);
    encolarCambioSync(SYNC_KEYS.CORTES_CAJA, cortesCaja);
  }, [cortesCaja, encolarCambioSync]);

  useEffect(() => {
    storageService.setJson(STORAGE_KEYS.TICKETS_REGISTRADOS, ticketsRegistrados);
    encolarCambioSync(SYNC_KEYS.TICKETS_REGISTRADOS, ticketsRegistrados, true);
  }, [ticketsRegistrados, encolarCambioSync]);

  const ticketsPendientesList = ticketsRegistrados.filter(
    (t) => !t.corteId && t.estado === 'Pagado',
  );
  const ventasPendientesCorte = Number(
    ticketsPendientesList.reduce((acc, t) => acc + getMontoParaCorte(t), 0).toFixed(2),
  );
  const ticketsPendientesCorte = ticketsPendientesList.length;

  const [adminNotificaciones, setAdminNotificaciones] = useState<AdminNotificacion[]>(() => {
    const leidasRaw = storageService.getJson<string[]>(STORAGE_KEYS.ADMIN_NOTIFS_LEIDAS, []);
    const leidas = new Set(Array.isArray(leidasRaw) ? leidasRaw : []);
    const customRaw = storageService.getJson<AdminNotificacion[]>(
      STORAGE_KEYS.ADMIN_NOTIFS_CUSTOM,
      [],
    );
    const custom = Array.isArray(customRaw) ? customRaw : [];

    const baseNotifs: AdminNotificacion[] = INITIAL_IOT_DEVICES
      .filter((d) => d.batteryPercentage <= BATTERY_THRESHOLDS.LOW)
      .map((d) => ({
        id: `notif-bat-${d.id}`,
        tipo: 'bateria' as const,
        titulo:
          d.batteryPercentage <= BATTERY_THRESHOLDS.CRITICAL
            ? `Batería crítica (${d.id})`
            : `Batería baja (${d.id})`,
        mensaje: `El botón de ${formatMesaLabel(d.tableId)} tiene ${d.batteryPercentage}% de batería.`,
        hora: d.lastConnection,
        vistaDestino: 'botones-aviso',
      }));

    if (INITIAL_CASH_CLOSINGS[0]) {
      const ultimo = INITIAL_CASH_CLOSINGS[0];
      baseNotifs.push({
        id: `notif-corte-${ultimo.id}`,
        tipo: 'corte',
        titulo: `Corte de caja ${ultimo.folio}`,
        mensaje: `Realizado por ${ultimo.responsible} por $${formatDecimal(ultimo.totalSales)}`,
        hora: ultimo.date,
        vistaDestino: 'caja',
      });
    }

    return [...custom, ...baseNotifs].filter((n) => !leidas.has(n.id));
  });

  const agregarAdminNotificacion = (
    notificacion: Omit<AdminNotificacion, 'id' | 'hora'>,
  ) => {
    const nueva: AdminNotificacion = {
      ...notificacion,
      id: `notif-${Date.now()}`,
      hora: formatTimeShort(),
    };
    setAdminNotificaciones((prev) => [nueva, ...prev]);
    const custom = storageService.getJson<AdminNotificacion[]>(
      STORAGE_KEYS.ADMIN_NOTIFS_CUSTOM,
      [],
    );
    const lista = Array.isArray(custom) ? custom : [];
    storageService.setJson(STORAGE_KEYS.ADMIN_NOTIFS_CUSTOM, [nueva, ...lista].slice(0, 20));
  };

  const descartarAdminNotificacion = (id: string) => {
    setAdminNotificaciones((prev) => prev.filter((n) => n.id !== id));
    const leidasActual = storageService.getJson<string[]>(STORAGE_KEYS.ADMIN_NOTIFS_LEIDAS, []);
    const leidas = Array.from(new Set([...(Array.isArray(leidasActual) ? leidasActual : []), id]));
    storageService.setJson(STORAGE_KEYS.ADMIN_NOTIFS_LEIDAS, leidas);

    const customActual = storageService.getJson<AdminNotificacion[]>(
      STORAGE_KEYS.ADMIN_NOTIFS_CUSTOM,
      [],
    );
    if (Array.isArray(customActual)) {
      storageService.setJson(
        STORAGE_KEYS.ADMIN_NOTIFS_CUSTOM,
        customActual.filter((n) => n.id !== id),
      );
    }
  };

  const registrarTicketCobro = (
    tableId: string,
    discount: number,
    tipPercent: number,
    method: 'Terminal Bancaria' | 'Efectivo en Mesa' | 'Transferencia QR / CoDi',
    customTipAmount?: number,
    redondeoAmount = 0,
  ): TicketRegistrado | null => {
    const table = tables.find((t) => t.id === tableId);
    if (!table || !table.currentOrder || table.currentOrder.items.length === 0) return null;

    const orden = Orden.fromJson(table.currentOrder);
    const lineas = table.currentOrder.items.map((i) => {
      const detalle = DetalleOrden.fromJson(i);
      const prod = menuItems.find((m) => m.id === i.menuItemId);
      const pct = detalle.getEffectiveDiscountPercent(prod);
      const unitPrice = detalle.getEffectiveUnitPrice(prod);
      const partes: string[] = [];
      if (pct > 0) partes.push(`Desc. -${pct}%`);
      if (i.selectedOption) partes.push(i.selectedOption);
      if (i.notes) partes.push(i.notes);
      return {
        cantidad: i.quantity,
        nombre: i.name,
        detalle: partes.join(' · ') || prod?.category || 'Menú ¡Hola, Café!',
        precioUnitario: unitPrice,
      };
    });

    const breakdown = orden.calculateBreakdown({
      discountPercent: discount,
      tipPercent,
      customTipAmount,
      roundUp: false,
      menuItems,
    });

    const redondeoSeguro = Number((redondeoAmount > 0 ? redondeoAmount : 0).toFixed(2));
    const totalCobrado = Number(
      (breakdown.base + breakdown.propina + redondeoSeguro).toFixed(2),
    );

    const pagoNormalizado: TicketRegistrado['pago'] =
      method === 'Efectivo en Mesa'
        ? 'Efectivo'
        : method === 'Transferencia QR / CoDi'
          ? 'Transferencia'
          : 'Tarjeta';

    const ahora = new Date();
    const hora = formatTime24h(ahora);
    const fechaClave = toLocalDateKey(ahora);
    const folioNum = FolioSequencer.obtenerSiguienteFolioCobro(ticketsRegistrados);
    const folioStr = `#${folioNum}`;

    const existente = ticketsRegistrados.find(
      (t) => t.folio === folioStr && t.fechaClave === fechaClave && !t.corteId,
    );
    if (existente) return existente;

    const nuevoTicket: TicketRegistrado = {
      id: `tkt-${folioNum}-${Date.now()}`,
      folio: folioStr,
      fechaClave,
      hora,
      pago: pagoNormalizado,
      estado: 'Pagado',
      mesa: String(table.number).padStart(2, '0'),
      mesero: currentUser?.name || table.currentOrder.waiterName || table.waiterName || 'Mesero',
      personas: table.guests || table.capacity || 2,
      lineas,
      subtotal: breakdown.subtotal,
      descuento: breakdown.descuento,
      propina: breakdown.propina,
      redondeo: redondeoSeguro,
      total: totalCobrado,
    };

    setTicketsRegistrados((prev) => [nuevoTicket, ...prev]);

    // Persistir en tablas relacionales MySQL (ordenes_comandas y detalles_orden)
    comandaService
      .registrarCobro({
        mesaId: tableId,
        folio: folioNum,
        subtotal: breakdown.subtotal,
        descuentoPorcentaje: discount,
        propina: breakdown.propina,
        total: totalCobrado,
        metodoPago: pagoNormalizado,
        items: table.currentOrder.items.map((it) => {
          const detalle = DetalleOrden.fromJson(it);
          const prod = menuItems.find((m) => m.id === it.menuItemId);
          return {
            productoId: it.menuItemId,
            cantidad: it.quantity,
            precioUnitario: detalle.getEffectiveUnitPrice(prod),
            notas: it.notes || it.selectedOption || undefined,
          };
        }),
      })
      .catch(() => {
        // Si falla la red transitoriamente, el estado local/sync preserva el ticket
      });

    const totalArt = nuevoTicket.lineas.reduce((s, l) => s + l.cantidad, 0);
    registrarEventoBitacora?.({
      categoria: 'caja-cobro',
      mesa: formatMesaLabel(tableId),
      folio: nuevoTicket.folio,
      titulo: 'Cuenta cobrada',
      detalle: `${nuevoTicket.pago} · ${totalArt} art. · Total ${formatMXN(nuevoTicket.total)}`,
      montoAfectado: nuevoTicket.total,
    });
    return nuevoTicket;
  };

  const procesarPagoYLiberar = (
    tableId: string,
    discount: number,
    tipPercent: number,
    method: 'Terminal Bancaria' | 'Efectivo en Mesa' | 'Transferencia QR / CoDi',
    customTipAmount?: number,
    redondeoAmount = 0,
  ) => {
    registrarTicketCobro(
      tableId,
      discount,
      tipPercent,
      method,
      customTipAmount,
      redondeoAmount,
    );

    const horaCierre = formatTime24h();
    setTables((prev) =>
      prev.map((t) =>
        t.id !== tableId
          ? t
          : {
              ...t,
              status: TABLE_STATUS.DISPONIBLE,
              guests: 0,
              hasAlert: false,
              alertType: undefined,
              lastClosedOrderId: t.currentOrder?.id || t.lastClosedOrderId,
              currentOrder: undefined,
            },
      ),
    );

    setBarAlerts((prev) => prev.filter((a) => a.tableId !== tableId));
    setCocinaTickets((prev) =>
      prev
        .map((k) =>
          k.tableId === tableId && k.status !== 'Entregadas'
            ? {
                ...k,
                status: 'Entregadas',
                closedAt: horaCierre,
                items: (k.items || []).map((it: any) => ({
                  ...it,
                  completed: true,
                  delivered: true,
                })),
              }
            : k,
        )
        .slice(0, 200),
    );
    cerrarCobroModal();
  };

  const realizarCorteCaja = (): CorteCajaItem | null => {
    const pendientes = ticketsRegistrados.filter((t) => !t.corteId && t.estado === 'Pagado');
    if (pendientes.length === 0 || ventasPendientesCorte <= 0) {
      return null;
    }

    const num = cortesCaja.length + 1;
    const nuevoId = `#${num < 10 ? `0${num}` : num}`;
    const totalNuevo = Number(
      pendientes.reduce((acc, t) => acc + getMontoParaCorte(t), 0).toFixed(2),
    );
    const ticketsNuevos = pendientes.length;
    const responsable = currentUser?.name || 'Administrador';
    const ahora = new Date();
    const fechaStr = ahora.toLocaleDateString('es-MX', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
    const horaStr = formatTime24h(ahora);
    const fechaClave = toLocalDateKey(ahora);

    const nuevoCorte: CorteCajaItem = {
      id: nuevoId,
      fecha: `${fechaStr} · ${horaStr}`,
      fechaClave,
      horaCorte: horaStr,
      mesero: responsable,
      total: totalNuevo,
      tickets: ticketsNuevos,
    };

    const idsPendientes = new Set(pendientes.map((t) => t.id));
    setTicketsRegistrados((prev) =>
      prev.map((t) => (idsPendientes.has(t.id) ? { ...t, corteId: nuevoId } : t)),
    );
    setCortesCaja((prev) => [nuevoCorte, ...prev]);

    // Persistir corte real en MySQL (cortes_caja) sin propinas y con redondeos
    const sumPorPago = (tipoPago: TicketRegistrado['pago']) =>
      Number(
        pendientes
          .filter((t) => t.pago === tipoPago)
          .reduce((acc, t) => acc + getMontoParaCorte(t), 0)
          .toFixed(2),
      );
    corteCajaService
      .registrarCorte({
        montoEfectivo: sumPorPago('Efectivo'),
        montoTarjeta: sumPorPago('Tarjeta'),
        montoTransferenciaQr: sumPorPago('Transferencia'),
        totalTickets: ticketsNuevos,
        observaciones: `Corte ${nuevoId} · ${responsable}`,
      })
      .catch(() => {
        // Si falla la red transitoriamente, se conserva en el historial local/sync
      });

    agregarAdminNotificacion({
      tipo: 'corte',
      titulo: `Corte de caja ${nuevoId} realizado`,
      mensaje: `Realizado por ${responsable} a las ${horaStr} h por $${formatDecimal(totalNuevo)} (${ticketsNuevos} tickets)`,
      vistaDestino: 'revision-tickets',
    });

    return nuevoCorte;
  };

  return {
    cashClosings,
    setCashClosings,
    cortesCaja,
    setCortesCaja,
    ticketsRegistrados,
    setTicketsRegistrados,
    ventasPendientesCorte,
    ticketsPendientesCorte,
    adminNotificaciones,
    registrarTicketCobro,
    procesarPagoYLiberar,
    realizarCorteCaja,
    agregarAdminNotificacion,
    descartarAdminNotificacion,
  };
}
