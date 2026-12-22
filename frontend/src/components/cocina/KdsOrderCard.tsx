import React from 'react';
import { Ban, CheckCircle2, Clock, History, UtensilsCrossed } from 'lucide-react';
import { KdsDish, KdsOrder, KdsStatus } from '../../models';

const STATUS_LABEL: Record<KdsStatus, string> = {
  new: 'NUEVA',
  preparing: 'EN PREPARACIÓN',
  ready: 'LISTA',
  delivered: 'ENTREGADA',
};

interface KdsOrderCardProps {
  order: KdsOrder;
  readOnly?: boolean;
  onAdvance?: (order: KdsOrder) => void;
  onMarkDishReady?: (order: KdsOrder, dish: KdsDish) => void;
}

export const KdsOrderCard: React.FC<KdsOrderCardProps> = ({
  order,
  readOnly = false,
  onAdvance,
  onMarkDishReady,
}) => {
  const totalPlatillos = order.dishes.reduce((acc, d) => acc + d.quantity, 0);
  const pendientesCount = order.dishes.filter((d) => !d.completed).length;
  const listosCount = order.dishes.length - pendientesCount;
  const isHistory = order.status === 'delivered';
  const soloLectura = readOnly || isHistory;

  const statusText =
    isHistory && order.cancelled ? 'MESA CANCELADA' : STATUS_LABEL[order.status];

  const cardStatusClass =
    order.status === 'delivered' ? 'kds-order-card--ready' : `kds-order-card--${order.status}`;

  return (
    <article
      className={`kds-order-card ${cardStatusClass} ${
        isHistory ? 'opacity-95' : ''
      } ${order.cancelled ? '!border-red-300' : ''}`}
    >
      <div>
        <div className="kds-order-title">
          <strong>{order.table}</strong>
          <span>{order.number}</span>
        </div>
        <div className="kds-order-meta">
          <span
            className={`kds-status ${
              isHistory && order.cancelled
                ? '!bg-red-100 !text-red-700'
                : isHistory
                  ? 'kds-status--ready'
                  : `kds-status--${order.status}`
            }`}
          >
            {statusText}
          </span>
          <span>Mesero: {order.waiter}</span>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#745853] bg-[#FAF7F2] border border-[#E8DFD8] rounded-lg px-3 py-2">
          <span className="inline-flex items-center gap-1.5">
            <UtensilsCrossed className="w-4 h-4 text-[#DF7B1B]" />
            {totalPlatillos} {totalPlatillos === 1 ? 'producto' : 'productos'}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-[#8C7D73]" />
            {order.createdAt}
            {order.closedAt ? ` → ${order.closedAt}` : ''}
          </span>
        </div>

        <div className="kds-divider" />

        <div className="kds-dish-list">
          {order.dishes.map((dish) => (
            <div
              className={`kds-dish border rounded-xl p-3.5 items-center transition-colors ${
                order.cancelled
                  ? 'bg-red-50/50 border-red-200'
                  : dish.completed
                    ? 'bg-[#ECFDF5] border-[#A7F3D0]'
                    : 'bg-[#FAF7F2] border-[#EDE4DC]'
              }`}
              key={`${order.id}-${dish.index}-${dish.name}`}
            >
              <span
                className={`kds-quantity shrink-0 ${
                  order.cancelled
                    ? '!bg-red-600 !text-white'
                    : dish.completed
                      ? '!bg-[#059669] !text-white'
                      : ''
                }`}
              >
                {dish.quantity}×
              </span>
              <div className="kds-dish-content">
                <strong
                  className={
                    order.cancelled
                      ? 'text-red-800 line-through'
                      : dish.completed
                        ? 'text-[#065F46]'
                        : ''
                  }
                >
                  {dish.name}
                </strong>
                {dish.option && (
                  <span className="inline-block w-fit px-2.5 py-1 rounded-md bg-white border border-[#E5DCD3] text-xs font-bold text-[#7B3F00]">
                    Opción: {dish.option}
                  </span>
                )}
                {dish.notes.map((note, noteIdx) => (
                  <span
                    className={note.allergy ? 'kds-note kds-note--allergy' : 'kds-note'}
                    key={`${order.id}-${dish.index}-${noteIdx}`}
                  >
                    {note.text}
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {!soloLectura && order.status === 'preparing' && !dish.completed && onMarkDishReady && (
                  <button
                    type="button"
                    onClick={() => onMarkDishReady(order, dish)}
                    title="Marcar este producto como listo y avisar al mesero"
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-black shadow-2xs transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Listo</span>
                  </button>
                )}

                {dish.completed && !order.cancelled && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#A7F3D0] text-[#047857] text-xs font-extrabold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{dish.delivered ? 'Entregado' : 'Listo'}</span>
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {!soloLectura && order.status === 'new' && onAdvance && (
        <button
          className="kds-order-action kds-order-action--new"
          onClick={() => onAdvance(order)}
          type="button"
        >
          Iniciar pedido
        </button>
      )}

      {!soloLectura && order.status === 'preparing' && onAdvance && (
        <button
          className="kds-order-action kds-order-action--preparing"
          onClick={() => onAdvance(order)}
          type="button"
        >
          {listosCount > 0 && pendientesCount > 0
            ? `Marcar restantes listos (${pendientesCount})`
            : 'Marcar como lista'}
        </button>
      )}

      {order.status === 'ready' && (
        <div className="mt-4 py-3.5 px-4 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] text-sm font-extrabold flex items-center justify-center gap-2 text-center">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>Lista · Esperando entrega del mesero</span>
        </div>
      )}

      {isHistory && (
        <div
          className={`mt-4 py-3 px-4 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-2 text-center ${
            order.cancelled
              ? 'bg-red-50 border-red-200 text-red-700'
              : 'bg-[#FAF8F5] border-[#E5DCD3] text-[#6E5A4E]'
          }`}
        >
          {order.cancelled ? (
            <>
              <Ban className="w-4 h-4 shrink-0" />
              <span>
                Mesa cancelada por mesero{order.closedAt ? ` · ${order.closedAt}` : ''}
              </span>
            </>
          ) : (
            <>
              <History className="w-4 h-4 shrink-0 text-[#059669]" />
              <span>
                Pedido completado{order.closedAt ? ` · Cerrado ${order.closedAt}` : ''}
              </span>
            </>
          )}
        </div>
      )}
    </article>
  );
};
