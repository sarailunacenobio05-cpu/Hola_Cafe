import { ActivityLogEntry, CocinaTicket, OrderItem, TableInfo, TableOrder } from '../types';
import { TABLE_STATUS } from '../constants';

const MAX_COCINA_TICKETS = 200;
const MAX_ACTIVITY_LOGS = 300;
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

function stripLegacyMockOrder(t: TableInfo): TableInfo {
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
  return t;
}

const TICKET_STATUS_RANK: Record<CocinaTicket['status'], number> = {
  Nuevas: 0,
  'En preparación': 1,
  Listas: 2,
  Entregadas: 3,
};

function mergeOrderItemsMonotonic(
  localOrder: TableOrder,
  remoteOrder: TableOrder,
): { items: OrderItem[]; removedItemIds: string[] } {
  const removedSet = new Set<string>([
    ...(localOrder.removedItemIds || []),
    ...(remoteOrder.removedItemIds || []),
  ]);

  const localById = new Map<string, OrderItem>();
  for (const li of localOrder.items) {
    localById.set(li.id, li);
  }

  const seenIds = new Set<string>();
  const merged: OrderItem[] = [];

  for (const ri of remoteOrder.items) {
    if (removedSet.has(ri.id)) continue;
    seenIds.add(ri.id);

    const li = localById.get(ri.id);
    if (!li) {
      merged.push(ri);
      continue;
    }

    const enviadoACocina = Boolean(li.enviadoACocina || ri.enviadoACocina);
    const entregado = Boolean(li.entregado || ri.entregado);
    const listoEnCocina = entregado ? false : Boolean(li.listoEnCocina || ri.listoEnCocina);

    // Si el producto aún no se ha enviado a cocina, conserva la edición más reciente (cantidad/notas)
    const preferLocalPending =
      !enviadoACocina && (li.updatedAt || 0) > (ri.updatedAt || 0);
    const base = preferLocalPending ? li : ri;

    merged.push({
      ...base,
      enviadoACocina,
      entregado,
      listoEnCocina,
      updatedAt: Math.max(li.updatedAt || 0, ri.updatedAt || 0) || undefined,
    });
  }

  // Preservar productos locales agregados/enviados que todavía no venían en la foto remota
  // (ej. cocina marcó lista una bebida mientras el mesero agregaba o enviaba comida a la misma mesa)
  for (const li of localOrder.items) {
    if (seenIds.has(li.id) || removedSet.has(li.id)) continue;
    merged.push(li);
  }

  return {
    items: merged,
    removedItemIds: Array.from(removedSet),
  };
}

/**
 * Fusiona mesas de forma monotónica con tombstones (`removedItemIds` y `lastClosedOrderId`).
 * - Si cocina o un segundo mesero envía una foto atrasada de la mesa, nunca se borran
 *   platillos recién agregados ni comandas recién abiertas.
 * - Si un producto se quitó/canceló o la mesa se cobró/liberó intencionalmente, los tombstones
 *   impiden que reaparezca.
 */
export function mergeTablesMonotonic(
  localTables: TableInfo[],
  remoteTables: TableInfo[],
): TableInfo[] {
  const cleanLocal = localTables.map(stripLegacyMockOrder);
  const cleanRemote = remoteTables.map(stripLegacyMockOrder);
  const localById = new Map<string, TableInfo>();
  for (const lt of cleanLocal) {
    localById.set(lt.id, lt);
  }

  return cleanRemote.map((rt) => {
    const lt = localById.get(rt.id);
    if (!lt) return rt;

    // Mesa local tiene comanda abierta, pero la foto remota no la trae:
    // solo aceptar el cierre si remoto registró explícitamente el cierre de esa misma comanda.
    if (lt.currentOrder && !rt.currentOrder) {
      if (rt.lastClosedOrderId && rt.lastClosedOrderId === lt.currentOrder.id) {
        return rt;
      }
      return {
        ...lt,
        capacity: rt.capacity ?? lt.capacity,
        device: rt.device ?? lt.device,
      };
    }

    // Foto remota trae una comanda vieja que ya fue cobrada/cancelada localmente: no resucitarla.
    if (!lt.currentOrder && rt.currentOrder) {
      if (lt.lastClosedOrderId && lt.lastClosedOrderId === rt.currentOrder.id) {
        return {
          ...lt,
          capacity: rt.capacity ?? lt.capacity,
          device: rt.device ?? lt.device,
        };
      }
      return rt;
    }

    if (!rt.currentOrder || !lt.currentOrder) return rt;
    if (rt.currentOrder.id !== lt.currentOrder.id) return rt;

    const { items: mergedItems, removedItemIds } = mergeOrderItemsMonotonic(
      lt.currentOrder,
      rt.currentOrder,
    );
    const sentItems = mergedItems.filter((i) => Boolean(i.enviadoACocina));
    const hasReadyUndelivered = sentItems.some((i) => Boolean(i.listoEnCocina) && !i.entregado);
    const hasCookingUndelivered = sentItems.some((i) => !i.listoEnCocina && !i.entregado);
    const allSentDelivered = sentItems.length > 0 && sentItems.every((i) => Boolean(i.entregado));

    let nextHasAlert = rt.hasAlert;
    let nextAlertType = rt.alertType;
    if (rt.alertType === 'Pedido listo en cocina' && !hasReadyUndelivered) {
      nextHasAlert = false;
      nextAlertType = undefined;
    } else if (hasReadyUndelivered && !rt.hasAlert) {
      nextHasAlert = true;
      nextAlertType = 'Pedido listo en cocina';
    }

    let nextStatus = rt.status;
    if (
      allSentDelivered &&
      (rt.status === TABLE_STATUS.EN_PREPARACION || rt.status === TABLE_STATUS.ATENDIDO)
    ) {
      nextStatus = TABLE_STATUS.EN_CONSUMO;
    } else if (
      hasCookingUndelivered &&
      !hasReadyUndelivered &&
      rt.status === TABLE_STATUS.ATENDIDO
    ) {
      nextStatus = TABLE_STATUS.EN_PREPARACION;
    } else if (
      hasCookingUndelivered &&
      (rt.status === TABLE_STATUS.EN_CONSUMO || rt.status === TABLE_STATUS.TOMANDO_COMANDA)
    ) {
      nextStatus = TABLE_STATUS.EN_PREPARACION;
    }

    return {
      ...rt,
      hasAlert: nextHasAlert,
      alertType: nextAlertType,
      status: nextStatus,
      currentOrder: {
        ...rt.currentOrder,
        items: mergedItems,
        removedItemIds: removedItemIds.length > 0 ? removedItemIds : undefined,
      },
    };
  });
}

/**
 * Fusiona tickets de cocina de forma monotónica:
 * - Nunca retrocede `completed`, `delivered` ni el estado (`Nuevas` -> `En preparación` -> `Listas` -> `Entregadas`).
 * - Preserva tickets locales recién enviados a cocina si otro dispositivo subió una foto atrasada,
 *   siempre que sus platillos sigan vigentes en la comanda activa de la mesa.
 */
export function mergeCocinaTicketsMonotonic(
  localTickets: CocinaTicket[],
  remoteTickets: CocinaTicket[],
  activeTables?: TableInfo[],
): CocinaTicket[] {
  const cleanLocal = localTickets.filter((k) => !LEGACY_MOCK_TICKET_IDS.has(k.id));
  const cleanRemote = remoteTickets.filter((k) => !LEGACY_MOCK_TICKET_IDS.has(k.id));
  const localById = new Map<string, CocinaTicket>();
  for (const lk of cleanLocal) {
    localById.set(lk.id, lk);
  }

  const tablesById = new Map<string, TableInfo>();
  if (activeTables) {
    for (const t of activeTables) {
      tablesById.set(t.id, t);
    }
  }

  const seenIds = new Set<string>();
  const merged: CocinaTicket[] = cleanRemote.map((rk) => {
    seenIds.add(rk.id);
    const lk = localById.get(rk.id);
    const activeTableOrder = tablesById.get(rk.tableId)?.currentOrder;
    const tableRemovedIds =
      activeTableOrder && activeTableOrder.folio === rk.orderFolio
        ? new Set(activeTableOrder.removedItemIds || [])
        : null;

    const filterRemovedIfActive = (
      items: CocinaTicket['items'],
      status: CocinaTicket['status'],
      cancelled?: boolean,
    ) => {
      if (status === 'Entregadas' || cancelled || !tableRemovedIds || tableRemovedIds.size === 0) {
        return items;
      }
      return items.filter((it) => !(it.orderItemId && tableRemovedIds.has(it.orderItemId)));
    };

    if (!lk) {
      const cleanedItems = filterRemovedIfActive(rk.items, rk.status, rk.cancelled);
      if (rk.status !== 'Entregadas' && cleanedItems.length === 0 && rk.items.length > 0) {
        return { ...rk, status: 'Entregadas', cancelled: true };
      }
      return { ...rk, items: cleanedItems };
    }

    const isCancelled = Boolean(rk.cancelled || lk.cancelled);
    const mergedItemsRaw = rk.items.map((ri, idx) => {
      const li =
        (ri.orderItemId ? lk.items.find((x) => x.orderItemId === ri.orderItemId) : undefined) ??
        lk.items[idx];
      if (!li || (li.name !== ri.name && !ri.orderItemId)) return ri;

      const delivered = Boolean(li.delivered || ri.delivered);
      const completed = delivered ? true : Boolean(li.completed || ri.completed);
      return {
        ...ri,
        completed,
        delivered,
      };
    });

    const baseStatus =
      TICKET_STATUS_RANK[lk.status] > TICKET_STATUS_RANK[rk.status] ? lk.status : rk.status;
    const mergedItems = filterRemovedIfActive(mergedItemsRaw, baseStatus, isCancelled);

    if (baseStatus !== 'Entregadas' && mergedItems.length === 0 && mergedItemsRaw.length > 0) {
      return {
        ...rk,
        status: 'Entregadas',
        closedAt: rk.closedAt || lk.closedAt,
        fechaClave: rk.fechaClave || lk.fechaClave,
        cancelled: true,
        items: mergedItemsRaw,
      };
    }

    const allDelivered = mergedItems.length > 0 && mergedItems.every((i) => Boolean(i.delivered));
    const allCompleted = mergedItems.length > 0 && mergedItems.every((i) => Boolean(i.completed));

    let nextStatus = baseStatus;
    if (allDelivered) {
      nextStatus = 'Entregadas';
    } else if (allCompleted && TICKET_STATUS_RANK[nextStatus] < TICKET_STATUS_RANK['Listas']) {
      nextStatus = 'Listas';
    }

    return {
      ...rk,
      status: nextStatus,
      closedAt: rk.closedAt || lk.closedAt,
      fechaClave: rk.fechaClave || lk.fechaClave,
      cancelled: isCancelled,
      items: mergedItems,
    };
  });

  // Conservar tickets locales recién enviados que aún no aparecían en la foto remota,
  // y también conservar tickets históricos ('Entregadas') para no perder historial de cocina.
  for (const lk of cleanLocal) {
    if (seenIds.has(lk.id)) continue;

    if (lk.status === 'Entregadas') {
      merged.push(lk);
      continue;
    }

    if (!activeTables) continue;
    const table = tablesById.get(lk.tableId);
    const order = table?.currentOrder;
    if (!order || order.folio !== lk.orderFolio) continue;

    const removedIds = new Set(order.removedItemIds || []);
    const survivingItems = lk.items.filter((ki) => {
      if (ki.orderItemId) {
        if (removedIds.has(ki.orderItemId)) return false;
        return order.items.some((oi) => oi.id === ki.orderItemId && Boolean(oi.enviadoACocina));
      }
      return order.items.some(
        (oi) =>
          Boolean(oi.enviadoACocina) &&
          oi.name === ki.name &&
          (oi.selectedOption || '') === (ki.option || ''),
      );
    });

    if (survivingItems.length > 0) {
      merged.unshift({
        ...lk,
        items: survivingItems,
      });
    }
  }

  return merged.slice(0, MAX_COCINA_TICKETS);
}

/**
 * Reconcilia el estado de `listoEnCocina` / `entregado` en las comandas de `tables`
 * a partir de `cocinaTickets`, garantizando que si Cocina marcó un platillo como listo
 * (aunque el snapshot de `tables` haya llegado desfasado), el Mesero siempre vea
 * "Listo para llevar" y pueda marcarlo entregado o cobrar sin quedar bloqueado.
 */
export function reconcileTablesWithCocinaTickets(
  tables: TableInfo[],
  cocinaTickets: CocinaTicket[],
): TableInfo[] {
  if (!Array.isArray(tables) || !Array.isArray(cocinaTickets) || cocinaTickets.length === 0) {
    return tables;
  }

  const ticketsByTable = new Map<string, CocinaTicket[]>();
  for (const k of cocinaTickets) {
    if (k.cancelled) continue;
    const list = ticketsByTable.get(k.tableId) || [];
    list.push(k);
    ticketsByTable.set(k.tableId, list);
  }

  let anyTableChanged = false;
  const nextTables = tables.map((table) => {
    const order = table.currentOrder;
    if (!order || !order.items.length) return table;

    const tableTickets = (ticketsByTable.get(table.id) || []).filter(
      (k) => k.orderFolio === order.folio,
    );
    if (tableTickets.length === 0) return table;

    const matchedKitchenItemKeys = new Set<string>();
    let orderChanged = false;

    const nextItems = order.items.map((oi) => {
      if (!oi.enviadoACocina || oi.entregado) return oi;

      let shouldBeReady = Boolean(oi.listoEnCocina);
      let shouldBeDelivered = Boolean(oi.entregado);

      for (const k of tableTickets) {
        const ticketAllReady = k.status === 'Listas' || k.status === 'Entregadas';
        const ticketAllDelivered = k.status === 'Entregadas';

        for (let idx = 0; idx < k.items.length; idx++) {
          const ki = k.items[idx];
          const key = `${k.id}:${idx}`;
          const matchById = Boolean(ki.orderItemId && ki.orderItemId === oi.id);
          const matchByName =
            !ki.orderItemId &&
            !matchedKitchenItemKeys.has(key) &&
            ki.name === oi.name &&
            (ki.option || '') === (oi.selectedOption || '');

          if (!matchById && !matchByName) continue;
          matchedKitchenItemKeys.add(key);

          if (ki.delivered || ticketAllDelivered) {
            shouldBeDelivered = true;
            shouldBeReady = false;
          } else if (ki.completed || ticketAllReady) {
            shouldBeReady = true;
          }
          break;
        }
      }

      if (shouldBeDelivered && !oi.entregado) {
        orderChanged = true;
        return { ...oi, entregado: true, listoEnCocina: false };
      }
      if (shouldBeReady && !oi.listoEnCocina) {
        orderChanged = true;
        return { ...oi, listoEnCocina: true };
      }
      return oi;
    });

    if (!orderChanged) return table;

    anyTableChanged = true;
    const sentItems = nextItems.filter((i) => Boolean(i.enviadoACocina));
    const hasReadyUndelivered = sentItems.some((i) => Boolean(i.listoEnCocina) && !i.entregado);
    const hasCookingUndelivered = sentItems.some((i) => !i.listoEnCocina && !i.entregado);
    const allSentDelivered = sentItems.length > 0 && sentItems.every((i) => Boolean(i.entregado));

    let nextStatus = table.status;
    let nextHasAlert = table.hasAlert;
    let nextAlertType = table.alertType;

    if (allSentDelivered) {
      nextStatus = TABLE_STATUS.EN_CONSUMO;
      if (nextAlertType === 'Pedido listo en cocina') {
        nextHasAlert = false;
        nextAlertType = undefined;
      }
    } else if (hasReadyUndelivered) {
      if (!hasCookingUndelivered) {
        nextStatus = TABLE_STATUS.ATENDIDO;
      }
      if (!nextHasAlert) {
        nextHasAlert = true;
        nextAlertType = 'Pedido listo en cocina';
      }
    }

    return {
      ...table,
      status: nextStatus,
      hasAlert: nextHasAlert,
      alertType: nextAlertType,
      currentOrder: {
        ...order,
        items: nextItems,
      },
    };
  });

  return anyTableChanged ? nextTables : tables;
}

/**
 * Fusiona entradas de bitácora por unión de IDs (nunca borra registros de otros dispositivos)
 * y mantiene las más recientes primero hasta MAX_ACTIVITY_LOGS.
 */
export function mergeActivityLogs(
  localLogs: ActivityLogEntry[],
  remoteLogs: ActivityLogEntry[],
): ActivityLogEntry[] {
  const byId = new Map<string, ActivityLogEntry>();
  for (const item of remoteLogs) {
    if (item?.id) byId.set(item.id, item);
  }
  for (const item of localLogs) {
    if (item?.id && !byId.has(item.id)) byId.set(item.id, item);
  }
  return Array.from(byId.values())
    .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
    .slice(0, MAX_ACTIVITY_LOGS);
}
