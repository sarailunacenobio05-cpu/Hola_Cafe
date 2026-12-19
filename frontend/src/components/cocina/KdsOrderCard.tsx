import React from 'react';
import { CheckCircle2, Clock, Trash2, UtensilsCrossed } from 'lucide-react';
import { KdsDish, KdsOrder, KdsStatus } from '../../models';

const STATUS_LABEL: Record<KdsStatus, string> = {
  new: 'NUEVA',
  preparing: 'EN PREPARACIÓN',
  ready: 'LISTA',
};

interface KdsOrderCardProps {
  order: KdsOrder;
  onAdvance: (order: KdsOrder) => void;
  onMarkDishReady: (order: KdsOrder, dish: KdsDish) => void;
  onCancelDish: (order: KdsOrder, dish: KdsDish) => void;
}

export const KdsOrderCard: React.FC<KdsOrderCardProps> = ({
  order,
  onAdvance,
  onMarkDishReady,
  onCancelDish,
}) => {
  const totalPlatillos = order.dishes.reduce((acc, d) => acc + d.quantity, 0);
  const pendientesCount = order.dishes.filter((d) => !d.completed).length;
  const listosCount = order.dishes.length - pendientesCount;

  return (
    <article className={`kds-order-card kds-order-card--${order.status}`}>
      <div>
        <div className="kds-order-title">
          <strong>{order.table}</strong>
          <span>{order.number}</span>
        </div>
        <div className="kds-order-meta">
          <span className={`kds-status kds-status--${order.status}`}>
            {STATUS_LABEL[order.status]}
          </span>
          <span>Mesero: {order.waiter}</span>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs font-semibold text-[#745853] bg-[#FAF7F2] border border-[#E8DFD8] rounded-lg px-3 py-2">
          <span className="inline-flex items-center gap-1.5">
            <UtensilsCrossed className="w-4 h-4 text-[#DF7B1B]" />
            {totalPlatillos} {totalPlatillos === 1 ? 'producto' : 'productos'}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-[#8C7D73]" />
            {order.createdAt}
          </span>
        </div>

        <div className="kds-divider" />

        <div className="kds-dish-list">
          {order.dishes.map((dish) => (
            <div
              className={`kds-dish border rounded-xl p-3.5 items-center transition-colors ${
                dish.completed
                  ? 'bg-[#ECFDF5] border-[#A7F3D0]'
                  : 'bg-[#FAF7F2] border-[#EDE4DC]'
              }`}
              key={`${order.id}-${dish.index}-${dish.name}`}
            >
              <span
                className={`kds-quantity shrink-0 ${
                  dish.completed ? '!bg-[#059669] !text-white' : ''
                }`}
              >
                {dish.quantity}×
              </span>
              <div className="kds-dish-content">
                <strong className={dish.completed ? 'text-[#065F46]' : ''}>{dish.name}</strong>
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
                {order.status === 'preparing' && !dish.completed && (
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

                {dish.completed && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#A7F3D0] text-[#047857] text-xs font-extrabold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{dish.delivered ? 'Entregado' : 'Listo'}</span>
                  </span>
                )}

                {order.status !== 'ready' && !dish.completed && (
                  <button
                    type="button"
                    onClick={() => onCancelDish(order, dish)}
                    title="Quitar producto por falta de ingredientes y avisar al mesero"
                    className="p-2 rounded-lg text-[#9CA3AF] hover:text-[#DC2626] hover:bg-red-50 border border-transparent hover:border-red-200 transition-colors shrink-0"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {order.status === 'new' && (
        <button
          className="kds-order-action kds-order-action--new"
          onClick={() => onAdvance(order)}
          type="button"
        >
          Iniciar pedido
        </button>
      )}

      {order.status === 'preparing' && (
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
    </article>
  );
};
