import { CocinaTicket, OrderItem, TableInfo } from '../types';
import { TABLE_STATUS } from '../constants';

const TICKET_STATUS_RANK: Record<CocinaTicket['status'], number> = {
  Nuevas: 0,
  'En preparación': 1,
  Listas: 2,
  Entregadas: 3,
};

function mergeOrderItemsMonotonic(
  localItems: OrderItem[],
  remoteItems: OrderItem[],
): OrderItem[] {
  const localById = new Map<string, OrderItem>();
  for (const li of localItems) {
    localById.set(li.id, li);
  }

  return remoteItems.map((ri) => {
    const li = localById.get(ri.id);
    if (!li) return ri;

    const enviadoACocina = Boolean(li.enviadoACocina || ri.enviadoACocina);
    const entregado = Boolean(li.entregado || ri.entregado);
    const listoEnCocina = entregado ? false : Boolean(li.listoEnCocina || ri.listoEnCocina);

    return {
      ...ri,
      enviadoACocina,
      entregado,
      listoEnCocina,
    };
  });
}

/**
 * Fusiona mesas de forma monotónica cuando ambas tienen la misma comanda activa (`currentOrder.id`).
 * Así, si el mesero ya marcó un producto como `entregado` y cocina envía una foto ligeramente
 * atrasada al marcar otro producto como `listo`, nunca se revierte lo ya entregado.
 */
export function mergeTablesMonotonic(
  localTables: TableInfo[],
  remoteTables: TableInfo[],
): TableInfo[] {
  const localById = new Map<string, TableInfo>();
  for (const lt of localTables) {
    localById.set(lt.id, lt);
  }

  return remoteTables.map((rt) => {
    const lt = localById.get(rt.id);
    if (!lt || !rt.currentOrder || !lt.currentOrder) return rt;
    if (rt.currentOrder.id !== lt.currentOrder.id) return rt;

    const mergedItems = mergeOrderItemsMonotonic(lt.currentOrder.items, rt.currentOrder.items);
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
    }

    return {
      ...rt,
      hasAlert: nextHasAlert,
      alertType: nextAlertType,
      status: nextStatus,
      currentOrder: {
        ...rt.currentOrder,
        items: mergedItems,
      },
    };
  });
}

/**
 * Fusiona tickets de cocina de forma monotónica para que `completed`, `delivered` y el estado
 * (`Nuevas` -> `En preparación` -> `Listas` -> `Entregadas`) nunca retrocedan por sincronizaciones concurrentes.
 */
export function mergeCocinaTicketsMonotonic(
  localTickets: CocinaTicket[],
  remoteTickets: CocinaTicket[],
): CocinaTicket[] {
  const localById = new Map<string, CocinaTicket>();
  for (const lk of localTickets) {
    localById.set(lk.id, lk);
  }

  return remoteTickets.map((rk) => {
    const lk = localById.get(rk.id);
    if (!lk) return rk;

    const mergedItems = rk.items.map((ri, idx) => {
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

    const allDelivered = mergedItems.length > 0 && mergedItems.every((i) => Boolean(i.delivered));
    const allCompleted = mergedItems.length > 0 && mergedItems.every((i) => Boolean(i.completed));

    let nextStatus =
      TICKET_STATUS_RANK[lk.status] > TICKET_STATUS_RANK[rk.status] ? lk.status : rk.status;
    if (allDelivered) {
      nextStatus = 'Entregadas';
    } else if (allCompleted && TICKET_STATUS_RANK[nextStatus] < TICKET_STATUS_RANK['Listas']) {
      nextStatus = 'Listas';
    }

    return {
      ...rk,
      status: nextStatus,
      items: mergedItems,
    };
  });
}
