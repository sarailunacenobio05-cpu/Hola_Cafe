import { useEffect, useRef, useState } from 'react';
import { CocinaTicket, MenuItem, OrderItem, TableInfo, User } from '../types';
import { INITIAL_KITCHEN_TICKETS, INITIAL_TABLES } from '../data/mockData';
import { ORDER_STATUS, STORAGE_KEYS, SYNC_KEYS, TABLE_STATUS } from '../constants';
import { BarAlert, FolioSequencer } from '../models';
import { mesaService, pushService, storageService } from '../services';
import {
  calculateDiscountedPrice,
  formatMesaLabel,
  formatMXN,
  formatTime24h,
  formatTimeShort,
  toLocalDateKey,
} from '../utils/formatters';
import type { RegistrarEventoParams } from './useActivityLog';

interface UseOrdersAndKitchenOptions {
  currentUser: User | null;
  encolarCambioSync: (clave: string, valor: unknown, inmediato?: boolean) => void;
  setBarAlerts: React.Dispatch<React.SetStateAction<BarAlert[]>>;
  setMesasAtendidas: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  registrarEventoBitacora?: (params: RegistrarEventoParams) => void;
}

const MAX_COCINA_HISTORY = 200;
const LEGACY_MOCK_ORDER_IDS = new Set([
  'ord-101',
  'ord-102',
  'ord-104',
  'ord-105',
  'ord-106',
  'ord-107',
  'ord-109',
]);
const LEGACY_MOCK_TICKET_IDS = new Set(['k-1', 'k-2', 'k-3']);

export function useOrdersAndKitchen({
  currentUser,
  encolarCambioSync,
  setBarAlerts,
  setMesasAtendidas,
  registrarEventoBitacora,
}: UseOrdersAndKitchenOptions) {
  const [activeTableId, setActiveTableIdState] = useState<string | null>(() =>
    storageService.getString(STORAGE_KEYS.ACTIVE_TABLE_ID, 'M01') || 'M01',
  );

  const selectTable = (tableId: string | null) => {
    setActiveTableIdState(tableId);
    if (tableId) {
      storageService.setString(STORAGE_KEYS.ACTIVE_TABLE_ID, tableId);
    } else {
      storageService.remove(STORAGE_KEYS.ACTIVE_TABLE_ID);
    }
  };

  const [tables, setTables] = useState<TableInfo[]>(() => {
    const parsed = storageService.getJson<TableInfo[]>(STORAGE_KEYS.TABLES_STATE, []);
    if (Array.isArray(parsed) && parsed.length > 0) {
      let ultimo = FolioSequencer.leerUltimoFolioGuardado(parsed);
      let huboCambio = false;
      const normalizadas = parsed.map((t) => {
        if (t.currentOrder && LEGACY_MOCK_ORDER_IDS.has(t.currentOrder.id)) {
          return {
            ...t,
            guests: 0,
            status: TABLE_STATUS.DISPONIBLE,
            hasAlert: false,
            alertType: undefined,
            lastClosedOrderId: t.currentOrder.id,
            currentOrder: undefined,
          };
        }
        const limpiaAlerta =
          t.hasAlert && t.alertType === 'Llamada de cliente'
            ? { ...t, hasAlert: false, alertType: undefined }
            : t;
        if (limpiaAlerta.currentOrder && (limpiaAlerta.currentOrder.folio >= 2000 || limpiaAlerta.currentOrder.folio < 1000)) {
          ultimo += 1;
          huboCambio = true;
          return {
            ...limpiaAlerta,
            currentOrder: {
              ...limpiaAlerta.currentOrder,
              folio: ultimo,
            },
          };
        }
        return limpiaAlerta;
      });
      if (huboCambio) {
        FolioSequencer.guardarUltimoFolio(ultimo);
      }
      return normalizadas;
    }
    return INITIAL_TABLES;
  });

  const [CocinaTickets, setCocinaTickets] = useState<CocinaTicket[]>(() => {
    const parsed = storageService.getJson<CocinaTicket[]>(STORAGE_KEYS.COCINA_TICKETS, []);
    if (Array.isArray(parsed) && storageService.getString(STORAGE_KEYS.COCINA_TICKETS)) {
      return parsed.filter((k) => !LEGACY_MOCK_TICKET_IDS.has(k.id));
    }
    return INITIAL_KITCHEN_TICKETS;
  });

  const tablesRef = useRef(tables);
  tablesRef.current = tables;

  const cocinaTicketsRef = useRef(CocinaTickets);
  cocinaTicketsRef.current = CocinaTickets;

  useEffect(() => {
    storageService.setJson(STORAGE_KEYS.TABLES_STATE, tables);
    encolarCambioSync(SYNC_KEYS.TABLES, tables, true);
  }, [tables, encolarCambioSync]);

  useEffect(() => {
    storageService.setJson(STORAGE_KEYS.COCINA_TICKETS, CocinaTickets);
    encolarCambioSync(SYNC_KEYS.COCINA_TICKETS, CocinaTickets, true);
  }, [CocinaTickets, encolarCambioSync]);

  const generarSiguienteFolio = (mesasActuales: TableInfo[]): number => {
    const siguiente = FolioSequencer.leerUltimoFolioGuardado(mesasActuales) + 1;
    FolioSequencer.guardarUltimoFolio(siguiente);
    encolarCambioSync(SYNC_KEYS.ULTIMO_FOLIO, String(siguiente));
    return siguiente;
  };

  const agregarItemToOrder = (
    tableId: string,
    item: MenuItem,
    selectedOption?: string,
    notes?: string,
    extraPrice = 0,
  ) => {
    const targetTable = tablesRef.current.find((t) => t.id === tableId);
    const nuevoFolio = !targetTable?.currentOrder
      ? generarSiguienteFolio(tablesRef.current)
      : undefined;

    setTables((prevTables) =>
      prevTables.map((t) => {
        if (t.id !== tableId) return t;

        let order = t.currentOrder;
        if (!order) {
          order = {
            id: `ord-${Date.now()}`,
            folio: nuevoFolio ?? generarSiguienteFolio(prevTables),
            tableId,
            waiterId: currentUser?.id || 'u-1',
            waiterName: currentUser?.name || 'Mesero',
            guestsCount: t.guests || 2,
            createdAt: formatTimeShort(),
            timeElapsedMinutes: 0,
            status: ORDER_STATUS.ABIERTA,
            items: [],
          };
        }

        const existingIdx = order.items.findIndex(
          (i) =>
            !i.enviadoACocina &&
            i.menuItemId === item.id &&
            i.selectedOption === selectedOption &&
            i.notes === notes,
        );

        const pctDescuento = item.discountPercent && item.discountPercent > 0 ? item.discountPercent : 0;
        const precioOriginal = Number((item.price + (extraPrice || 0)).toFixed(2));
        const precioFinalUnitario = calculateDiscountedPrice(precioOriginal, pctDescuento);

        const newItems = [...order.items];
        const ahoraMs = Date.now();
        if (existingIdx >= 0) {
          newItems[existingIdx] = {
            ...newItems[existingIdx],
            price: precioFinalUnitario,
            originalPrice: precioOriginal,
            discountPercent: pctDescuento,
            quantity: newItems[existingIdx].quantity + 1,
            updatedAt: ahoraMs,
          };
        } else {
          newItems.push({
            id: `item-${ahoraMs}-${Math.random().toString(36).substring(2, 6)}`,
            menuItemId: item.id,
            name: item.name,
            price: precioFinalUnitario,
            originalPrice: precioOriginal,
            discountPercent: pctDescuento,
            quantity: 1,
            selectedOption,
            notes,
            enviadoACocina: false,
            updatedAt: ahoraMs,
          });
        }

        return {
          ...t,
          status:
            t.status === TABLE_STATUS.DISPONIBLE ? TABLE_STATUS.TOMANDO_COMANDA : t.status,
          currentOrder: {
            ...order,
            items: newItems,
          },
        };
      }),
    );
  };

  const actualizarItemQuantity = (tableId: string, itemId: string, delta: number) => {
    const mesaActual = tablesRef.current.find((t) => t.id === tableId);
    const itemPrevio = mesaActual?.currentOrder?.items.find((i) => i.id === itemId);
    if (itemPrevio && delta < 0) {
      const nuevaCant = itemPrevio.quantity + delta;
      const opcionTxt = itemPrevio.selectedOption ? ` (${itemPrevio.selectedOption})` : '';
      const monto = Math.abs(delta) * itemPrevio.price;
      registrarEventoBitacora?.({
        categoria: 'mesero-eliminado',
        mesa: formatMesaLabel(tableId),
        folio: mesaActual?.currentOrder ? `#${mesaActual.currentOrder.folio}` : undefined,
        titulo: nuevaCant <= 0 ? 'Producto eliminado de comanda' : 'Cantidad reducida en comanda',
        detalle:
          nuevaCant <= 0
            ? `${itemPrevio.quantity}× ${itemPrevio.name}${opcionTxt} (${formatMXN(itemPrevio.quantity * itemPrevio.price)})`
            : `Se descontó ${Math.abs(delta)}× ${itemPrevio.name}${opcionTxt} (quedó en ${nuevaCant})`,
        montoAfectado: monto,
      });
    }

    setTables((prev) =>
      prev.map((t) => {
        if (t.id !== tableId || !t.currentOrder) return t;
        let wasRemoved = false;
        const newItems = t.currentOrder.items
          .map((item) => {
            if (item.id === itemId) {
              const newQty = item.quantity + delta;
              if (newQty <= 0) {
                wasRemoved = true;
                return null;
              }
              return { ...item, quantity: newQty, updatedAt: Date.now() };
            }
            return item;
          })
          .filter(Boolean) as OrderItem[];

        const removedItemIds = wasRemoved
          ? Array.from(new Set([...(t.currentOrder.removedItemIds || []), itemId]))
          : t.currentOrder.removedItemIds;

        return {
          ...t,
          currentOrder: {
            ...t.currentOrder,
            items: newItems,
            removedItemIds,
          },
        };
      }),
    );
  };

  const eliminarItemFromOrder = (tableId: string, itemId: string) => {
    const mesaActual = tablesRef.current.find((t) => t.id === tableId);
    const itemPrevio = mesaActual?.currentOrder?.items.find((i) => i.id === itemId);
    if (itemPrevio) {
      const opcionTxt = itemPrevio.selectedOption ? ` (${itemPrevio.selectedOption})` : '';
      const monto = itemPrevio.quantity * itemPrevio.price;
      registrarEventoBitacora?.({
        categoria: 'mesero-eliminado',
        mesa: formatMesaLabel(tableId),
        folio: mesaActual?.currentOrder ? `#${mesaActual.currentOrder.folio}` : undefined,
        titulo: itemPrevio.enviadoACocina
          ? 'Producto cancelado en cocina (por mesero)'
          : 'Producto eliminado de comanda',
        detalle: `${itemPrevio.quantity}× ${itemPrevio.name}${opcionTxt} (${formatMXN(monto)})`,
        montoAfectado: monto,
      });
    }

    setTables((prev) =>
      prev.map((t) => {
        if (t.id !== tableId || !t.currentOrder) return t;
        const remainingItems = t.currentOrder.items.filter((i) => i.id !== itemId);
        const remainingReady = remainingItems.some(
          (i) => Boolean(i.listoEnCocina) && !i.entregado,
        );
        const remainingInKitchen = remainingItems.some(
          (i) => Boolean(i.enviadoACocina) && !i.entregado,
        );
        const hasDelivered = remainingItems.some((i) => Boolean(i.entregado));

        let nextStatus = t.status;
        if (itemPrevio?.enviadoACocina && !remainingInKitchen) {
          nextStatus = hasDelivered ? TABLE_STATUS.EN_CONSUMO : TABLE_STATUS.TOMANDO_COMANDA;
        }

        return {
          ...t,
          status: nextStatus,
          hasAlert:
            !remainingReady && t.alertType === 'Pedido listo en cocina' ? false : t.hasAlert,
          alertType:
            !remainingReady && t.alertType === 'Pedido listo en cocina' ? undefined : t.alertType,
          currentOrder: {
            ...t.currentOrder,
            items: remainingItems,
            removedItemIds: Array.from(new Set([...(t.currentOrder.removedItemIds || []), itemId])),
          },
        };
      }),
    );

    if (itemPrevio?.enviadoACocina) {
      const horaCierre = formatTime24h();
      setCocinaTickets((prev) =>
        prev
          .map((k) => {
            if (k.tableId !== tableId || k.status === 'Entregadas') return k;
            let removed = false;
            const remainingKitchenItems = k.items.filter((ki) => {
              if (removed || ki.delivered) return true;
              const matchById = Boolean(ki.orderItemId && ki.orderItemId === itemId);
              const matchByName =
                !ki.orderItemId &&
                ki.name === itemPrevio.name &&
                (ki.option || '') === (itemPrevio.selectedOption || '');
              if (matchById || matchByName) {
                removed = true;
                return false;
              }
              return true;
            });

            if (!removed) return k;
            if (remainingKitchenItems.length === 0) {
              return {
                ...k,
                status: 'Entregadas' as const,
                closedAt: horaCierre,
                cancelled: true,
              };
            }
            const allDelivered = remainingKitchenItems.every((ki) => Boolean(ki.delivered));
            const allCompleted = remainingKitchenItems.every((ki) => Boolean(ki.completed));
            const nextStatus: CocinaTicket['status'] = allDelivered
              ? 'Entregadas'
              : allCompleted
                ? 'Listas'
                : k.status;
            return {
              ...k,
              items: remainingKitchenItems,
              status: nextStatus,
              closedAt: allDelivered ? horaCierre : k.closedAt,
            };
          })
          .slice(0, MAX_COCINA_HISTORY),
      );
    }
  };

  const actualizarNotaItemOrder = (tableId: string, itemId: string, notes?: string) => {
    setTables((prev) =>
      prev.map((t) => {
        if (t.id !== tableId || !t.currentOrder) return t;
        return {
          ...t,
          currentOrder: {
            ...t.currentOrder,
            items: t.currentOrder.items.map((i) =>
              i.id === itemId
                ? { ...i, notes: notes?.trim() || undefined, updatedAt: Date.now() }
                : i,
            ),
          },
        };
      }),
    );
  };

  const enviarOrdenACocina = (tableId: string) => {
    const table = tablesRef.current.find((t) => t.id === tableId);
    if (!table || !table.currentOrder || table.currentOrder.items.length === 0) return;

    const itemsPendientes = table.currentOrder.items.filter((i) => !i.enviadoACocina);
    if (itemsPendientes.length === 0) return;

    const meseroIdEnvio = currentUser?.id || table.currentOrder.waiterId;
    const meseroNombreEnvio = currentUser?.name || table.currentOrder.waiterName;

    const ticketNuevoCocina: CocinaTicket = {
      id: `k-${Date.now()}`,
      orderFolio: table.currentOrder.folio,
      tableId,
      waiterId: meseroIdEnvio,
      waiterName: meseroNombreEnvio,
      createdAt: formatTimeShort(),
      fechaClave: toLocalDateKey(),
      elapsedMinutes: 1,
      status: 'Nuevas',
      allergies: itemsPendientes.some((i) => i.notes?.toLowerCase().includes('alergia'))
        ? ['ALERGIA: Verificar notas']
        : [],
      items: itemsPendientes.map((i) => ({
        orderItemId: i.id,
        name: i.name,
        quantity: i.quantity,
        option: i.selectedOption,
        notes: i.notes,
        completed: false,
        delivered: false,
      })),
    };

    const resumenEnvio = itemsPendientes
      .map((i) => `${i.quantity}× ${i.name}${i.selectedOption ? ` (${i.selectedOption})` : ''}`)
      .join(', ');
    const montoEnvio = itemsPendientes.reduce((s, i) => s + i.price * i.quantity, 0);
    registrarEventoBitacora?.({
      categoria: 'mesero-comanda',
      mesa: formatMesaLabel(tableId),
      folio: `#${table.currentOrder.folio}`,
      titulo: 'Pedido enviado a cocina',
      detalle: resumenEnvio,
      montoAfectado: montoEnvio,
    });

    setCocinaTickets((prev) => [ticketNuevoCocina, ...prev].slice(0, MAX_COCINA_HISTORY));

    setTables((prev) =>
      prev.map((t) => {
        if (t.id !== tableId || !t.currentOrder) return t;
        return {
          ...t,
          status: TABLE_STATUS.EN_PREPARACION,
          currentOrder: {
            ...t.currentOrder,
            status: ORDER_STATUS.EN_PREPARACION,
            items: t.currentOrder.items.map((i) => ({ ...i, enviadoACocina: true })),
          },
        };
      }),
    );
  };

  const matchOrderItemToKitchenItem = (
    orderItem: OrderItem,
    kitchenItem: CocinaTicket['items'][number],
    onlyUnready: boolean,
  ): boolean => {
    if (kitchenItem.orderItemId && orderItem.id === kitchenItem.orderItemId) {
      return true;
    }
    if (!orderItem.enviadoACocina || orderItem.entregado) return false;
    if (onlyUnready && orderItem.listoEnCocina) return false;
    return (
      orderItem.name === kitchenItem.name &&
      (orderItem.selectedOption || '') === (kitchenItem.option || '')
    );
  };

  const actualizarCocinaTicketStatus = (
    ticketId: string,
    newStatus: CocinaTicket['status'],
  ) => {
    const ticket = cocinaTicketsRef.current.find((k) => k.id === ticketId);

    setCocinaTickets((prev) =>
      prev.map((k) => {
        if (k.id !== ticketId) return k;
        if (newStatus === 'Listas') {
          return {
            ...k,
            status: newStatus,
            items: k.items.map((it) => ({ ...it, completed: true })),
          };
        }
        if (newStatus === 'Entregadas') {
          return {
            ...k,
            status: newStatus,
            items: k.items.map((it) => ({ ...it, completed: true, delivered: true })),
          };
        }
        return { ...k, status: newStatus };
      }),
    );

    if (ticket && newStatus === 'En preparación') {
      const detalle = ticket.items.map((i) => `${i.quantity}× ${i.name}`).join(', ');
      registrarEventoBitacora?.({
        categoria: 'cocina-estado',
        origen: 'Cocina',
        mesa: formatMesaLabel(ticket.tableId),
        folio: `#${ticket.orderFolio}`,
        titulo: 'Cocina inició preparación',
        detalle,
      });
    } else if (ticket && newStatus === 'Listas') {
      const mesaLabel = formatMesaLabel(ticket.tableId);
      const detalle = ticket.items.map((i) => `${i.quantity}× ${i.name}`).join(', ');
      registrarEventoBitacora?.({
        categoria: 'cocina-estado',
        origen: 'Cocina',
        mesa: mesaLabel,
        folio: `#${ticket.orderFolio}`,
        titulo: 'Pedido completo listo en cocina',
        detalle,
      });
      const pendientes = ticket.items.filter((i) => !i.completed);
      const listaParaMensaje = pendientes.length > 0 ? pendientes : ticket.items;
      const resumenPlatillos = listaParaMensaje
        .map((i) => `${i.quantity}x ${i.name}`)
        .slice(0, 2)
        .join(', ');
      const nuevaAlertaCocina: BarAlert = {
        id: `al-cocina-${ticket.id}-${Date.now()}`,
        tableId: ticket.tableId,
        message: `Pedido #${ticket.orderFolio} listo en cocina para llevar a ${mesaLabel}${resumenPlatillos ? ` (${resumenPlatillos})` : ''}`,
        time: formatTimeShort(),
        tipo: 'cocina',
        waiterId: ticket.waiterId,
        waiterName: ticket.waiterName,
      };

      setBarAlerts((prev) => [nuevaAlertaCocina, ...prev]);
      setMesasAtendidas((prev) => ({ ...prev, [ticket.tableId]: false }));
      pushService.notificarMeseros(
        `Pedido listo · ${mesaLabel}`,
        nuevaAlertaCocina.message,
        '/mesas',
        `cocina-${ticket.tableId}`,
      );
      setTables((prev) =>
        prev.map((t) => {
          if (t.id !== ticket.tableId) return t;
          const updatedOrder = t.currentOrder
            ? {
                ...t.currentOrder,
                items: t.currentOrder.items.map((oi) => {
                  const coincide = ticket.items.some(
                    (ki) => !ki.delivered && matchOrderItemToKitchenItem(oi, ki, false),
                  );
                  return coincide && !oi.entregado ? { ...oi, listoEnCocina: true } : oi;
                }),
              }
            : t.currentOrder;
          return {
            ...t,
            status: TABLE_STATUS.ATENDIDO,
            hasAlert: true,
            alertType: 'Pedido listo en cocina',
            currentOrder: updatedOrder,
          };
        }),
      );
    } else if (ticket && newStatus === 'Entregadas') {
      setBarAlerts((prev) =>
        prev.filter((a) => !(a.tableId === ticket.tableId && a.tipo === 'cocina')),
      );
      setMesasAtendidas((prev) => ({ ...prev, [ticket.tableId]: true }));
      setTables((prev) =>
        prev.map((t) =>
          t.id === ticket.tableId
            ? {
                ...t,
                status: TABLE_STATUS.EN_CONSUMO,
                hasAlert: false,
                alertType: undefined,
                currentOrder: t.currentOrder
                  ? {
                      ...t.currentOrder,
                      items: t.currentOrder.items.map((i) =>
                        i.enviadoACocina ? { ...i, entregado: true, listoEnCocina: false } : i,
                      ),
                    }
                  : t.currentOrder,
              }
            : t,
        ),
      );
    }
  };

  const marcarItemCocinaListo = (ticketId: string, itemIndex: number) => {
    const ticket = cocinaTicketsRef.current.find((k) => k.id === ticketId);
    if (!ticket || !ticket.items[itemIndex] || ticket.items[itemIndex].completed) return;

    const itemListo = ticket.items[itemIndex];
    const todosListos = ticket.items.every((it, idx) => idx === itemIndex || Boolean(it.completed));
    const mesaLabel = formatMesaLabel(ticket.tableId);

    setCocinaTickets((prev) =>
      prev.map((k) => {
        if (k.id !== ticketId) return k;
        const updatedItems = k.items.map((it, idx) =>
          idx === itemIndex ? { ...it, completed: true } : it,
        );
        return {
          ...k,
          status: updatedItems.every((it) => Boolean(it.completed)) ? 'Listas' : 'En preparación',
          items: updatedItems,
        };
      }),
    );

    const nuevaAlertaCocina: BarAlert = {
      id: `al-cocina-item-${ticket.id}-${itemIndex}-${Date.now()}`,
      tableId: ticket.tableId,
      message: todosListos
        ? `Pedido #${ticket.orderFolio} completo listo en cocina para ${mesaLabel} (último: ${itemListo.quantity}x ${itemListo.name})`
        : `${itemListo.quantity}x ${itemListo.name} listo en cocina para llevar a ${mesaLabel} (#${ticket.orderFolio})`,
      time: formatTimeShort(),
      tipo: 'cocina',
      waiterId: ticket.waiterId,
      waiterName: ticket.waiterName,
    };

    registrarEventoBitacora?.({
      categoria: 'cocina-estado',
      origen: 'Cocina',
      mesa: mesaLabel,
      folio: `#${ticket.orderFolio}`,
      titulo: todosListos ? 'Pedido completo listo en cocina' : 'Producto listo en cocina',
      detalle: `${itemListo.quantity}× ${itemListo.name}${itemListo.option ? ` (${itemListo.option})` : ''}`,
    });

    setBarAlerts((prev) => [nuevaAlertaCocina, ...prev]);
    setMesasAtendidas((prev) => ({ ...prev, [ticket.tableId]: false }));
    pushService.notificarMeseros(
      todosListos ? `Pedido listo · ${mesaLabel}` : `Producto listo · ${mesaLabel}`,
      nuevaAlertaCocina.message,
      '/mesas',
      `cocina-${ticket.tableId}-${itemIndex}`,
    );

    setTables((prev) =>
      prev.map((t) => {
        if (t.id !== ticket.tableId) return t;
        let actualizado = false;
        const updatedOrder = t.currentOrder
          ? {
              ...t.currentOrder,
              items: t.currentOrder.items.map((oi) => {
                if (actualizado) return oi;
                if (matchOrderItemToKitchenItem(oi, itemListo, true)) {
                  actualizado = true;
                  return { ...oi, listoEnCocina: true };
                }
                return oi;
              }),
            }
          : t.currentOrder;
        return {
          ...t,
          status: todosListos ? TABLE_STATUS.ATENDIDO : t.status,
          hasAlert: true,
          alertType: 'Pedido listo en cocina',
          currentOrder: updatedOrder,
        };
      }),
    );
  };

  const marcarItemEntregadoEnMesa = (tableId: string, orderItemId: string) => {
    const table = tablesRef.current.find((t) => t.id === tableId);
    const targetItem = table?.currentOrder?.items.find((i) => i.id === orderItemId);
    if (!targetItem || targetItem.entregado) return;

    registrarEventoBitacora?.({
      categoria: 'mesero-entrega',
      mesa: formatMesaLabel(tableId),
      folio: table?.currentOrder ? `#${table.currentOrder.folio}` : undefined,
      titulo: 'Producto entregado en mesa',
      detalle: `${targetItem.quantity}× ${targetItem.name}${
        targetItem.selectedOption ? ` (${targetItem.selectedOption})` : ''
      }`,
    });

    const remainingReady = (table?.currentOrder?.items || []).some(
      (i) => i.id !== orderItemId && Boolean(i.listoEnCocina) && !i.entregado,
    );
    const remainingInKitchen = (table?.currentOrder?.items || []).some(
      (i) => i.id !== orderItemId && Boolean(i.enviadoACocina) && !i.entregado,
    );

    setTables((prev) =>
      prev.map((t) => {
        if (t.id !== tableId || !t.currentOrder) return t;
        return {
          ...t,
          hasAlert: remainingReady ? t.hasAlert : t.alertType === 'Pedido listo en cocina' ? false : t.hasAlert,
          alertType:
            !remainingReady && t.alertType === 'Pedido listo en cocina' ? undefined : t.alertType,
          status:
            !remainingReady && !remainingInKitchen
              ? TABLE_STATUS.EN_CONSUMO
              : remainingInKitchen
                ? TABLE_STATUS.EN_PREPARACION
                : t.status,
          currentOrder: {
            ...t.currentOrder,
            items: t.currentOrder.items.map((i) =>
              i.id === orderItemId ? { ...i, entregado: true, listoEnCocina: false } : i,
            ),
          },
        };
      }),
    );

    if (!remainingReady) {
      setBarAlerts((prev) => prev.filter((a) => !(a.tableId === tableId && a.tipo === 'cocina')));
      setMesasAtendidas((prev) => ({ ...prev, [tableId]: true }));
    }

    setCocinaTickets((prev) =>
      prev.map((k) => {
        if (k.tableId !== tableId || k.status === 'Entregadas') return k;
        let matched = false;
        const updatedItems = k.items.map((ki) => {
          if (matched || ki.delivered) return ki;
          if (
            (ki.orderItemId && ki.orderItemId === orderItemId) ||
            (!ki.orderItemId &&
              ki.name === targetItem.name &&
              (ki.option || '') === (targetItem.selectedOption || ''))
          ) {
            matched = true;
            return { ...ki, completed: true, delivered: true };
          }
          return ki;
        });
        if (!matched) return k;
        const allDelivered = updatedItems.every((ki) => Boolean(ki.delivered));
        const allCompleted = updatedItems.every((ki) => Boolean(ki.completed));
        return {
          ...k,
          items: updatedItems,
          status: allDelivered ? 'Entregadas' : allCompleted ? 'Listas' : k.status,
          closedAt: allDelivered ? formatTime24h() : k.closedAt,
        };
      }),
    );
  };

  const alternarItemCocinaCompletado = (ticketId: string, itemIndex: number) => {
    setCocinaTickets((prev) =>
      prev.map((k) => {
        if (k.id !== ticketId) return k;
        const updated = [...k.items];
        updated[itemIndex] = {
          ...updated[itemIndex],
          completed: !updated[itemIndex].completed,
        };
        return { ...k, items: updated };
      }),
    );
  };

  const cancelarProductoDesdeCocina = (
    ticketId: string,
    itemIndex: number,
    motivo?: string,
  ) => {
    const ticket = cocinaTicketsRef.current.find((k) => k.id === ticketId);
    if (!ticket || !ticket.items[itemIndex]) return;

    const itemCancelado = ticket.items[itemIndex];
    const razon = (motivo || '').trim() || 'Falta de ingredientes';
    const mesaLabel = formatMesaLabel(ticket.tableId);

    setCocinaTickets((prev) =>
      prev
        .map((k) =>
          k.id !== ticketId
            ? k
            : { ...k, items: k.items.filter((_, idx) => idx !== itemIndex) },
        )
        .filter((k) => k.items.length > 0),
    );

    setTables((prev) =>
      prev.map((t) => {
        if (t.id !== ticket.tableId) return t;
        if (!t.currentOrder) {
          return {
            ...t,
            status: TABLE_STATUS.CANCELACION,
            hasAlert: true,
            alertType: 'Llamada de cliente',
          };
        }
        let removedId: string | null = null;
        const nuevosItems = t.currentOrder.items.filter((it) => {
          if (removedId !== null) return true;
          const matchById = Boolean(itemCancelado.orderItemId && it.id === itemCancelado.orderItemId);
          const matchByName =
            !itemCancelado.orderItemId &&
            it.name === itemCancelado.name &&
            (it.selectedOption || '') === (itemCancelado.option || '');
          if (matchById || matchByName) {
            removedId = it.id;
            return false;
          }
          return true;
        });
        const removedItemIds = removedId
          ? Array.from(new Set([...(t.currentOrder.removedItemIds || []), removedId]))
          : t.currentOrder.removedItemIds;
        return {
          ...t,
          status: TABLE_STATUS.CANCELACION,
          hasAlert: true,
          alertType: 'Llamada de cliente',
          currentOrder: {
            ...t.currentOrder,
            status: ORDER_STATUS.ABIERTA,
            items: nuevosItems,
            removedItemIds,
          },
        };
      }),
    );

    const alertaCancelacion: BarAlert = {
      id: `al-cancel-${ticket.id}-${Date.now()}`,
      tableId: ticket.tableId,
      message: `Cocina canceló ${itemCancelado.quantity}x ${itemCancelado.name} en ${mesaLabel} (${razon}). Avisa al comensal para elegir otra opción.`,
      time: formatTimeShort(),
      tipo: 'cocina-cancelacion',
      waiterId: ticket.waiterId,
      waiterName: ticket.waiterName,
    };
    setBarAlerts((prev) => [alertaCancelacion, ...prev]);
    setMesasAtendidas((prev) => ({ ...prev, [ticket.tableId]: false }));
    pushService.notificarMeseros(
      `Sin ingredientes · ${mesaLabel}`,
      alertaCancelacion.message,
      '/mesas',
      `cancel-${ticket.tableId}`,
    );
  };

  const liberarMesaDirectamente = (
    tableId: string,
    motivo: 'cancelacion' | 'cobro' = 'cancelacion',
  ) => {
    const esCancelacion = motivo === 'cancelacion';
    if (esCancelacion) {
      const mesaCancelada = tablesRef.current.find((t) => t.id === tableId);
      const itemsCancelados = mesaCancelada?.currentOrder?.items || [];
      const totalCancelado = itemsCancelados.reduce((s, i) => s + i.price * i.quantity, 0);
      const resumenCancelado =
        itemsCancelados.length > 0
          ? itemsCancelados
              .map((i) => `${i.quantity}× ${i.name}${i.selectedOption ? ` (${i.selectedOption})` : ''}`)
              .join(', ')
          : 'Mesa sin productos cargados';

      registrarEventoBitacora?.({
        categoria: 'mesero-cancelacion',
        mesa: formatMesaLabel(tableId),
        folio: mesaCancelada?.currentOrder ? `#${mesaCancelada.currentOrder.folio}` : undefined,
        titulo: 'Mesa liberada',
        detalle: `${resumenCancelado} · Total liberado: ${formatMXN(totalCancelado)}`,
        montoAfectado: totalCancelado,
      });
    }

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
                status: 'Entregadas' as const,
                closedAt: horaCierre,
                cancelled: esCancelacion,
                items: k.items.map((it) => ({ ...it, completed: true, delivered: true })),
              }
            : k,
        )
        .slice(0, MAX_COCINA_HISTORY),
    );
    mesaService.cambiarEstado(tableId, TABLE_STATUS.DISPONIBLE).catch(() => {});
  };

  return {
    tables,
    setTables,
    tablesRef,
    activeTableId,
    selectTable,
    CocinaTickets,
    setCocinaTickets,
    cocinaTicketsRef,
    agregarItemToOrder,
    actualizarItemQuantity,
    actualizarNotaItemOrder,
    eliminarItemFromOrder,
    enviarOrdenACocina,
    actualizarCocinaTicketStatus,
    marcarItemCocinaListo,
    marcarItemEntregadoEnMesa,
    alternarItemCocinaCompletado,
    cancelarProductoDesdeCocina,
    liberarMesaDirectamente,
  };
}
