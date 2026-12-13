import React from 'react';
import {
  Bell,
  CheckCircle2,
  ChefHat,
  CreditCard,
  MessageSquarePlus,
  Minus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { BarAlert } from '../../models';
import { OrderItem } from '../../types';

interface PanelComandaActivaProps {
  numeroMesaFormateado: string;
  folioActual: number;
  meseroActual: string;
  mesaConAlerta: boolean;
  alertaActivaMesa?: BarAlert;
  orderItems: OrderItem[];
  itemsPendientes: OrderItem[];
  itemsEnviados: OrderItem[];
  tieneProductoEntregado: boolean;
  subtotal: number;
  totalArticulos: number;
  onMarcarAtendida: () => void;
  onUpdateQuantity: (itemId: string, delta: number) => void;
  onEditNote: (item: OrderItem) => void;
  onRemoveItem: (itemId: string) => void;
  onEnviarACocina: () => void;
  onCobrar: () => void;
  onCancelarMesa: () => void;
}

export const PanelComandaActiva: React.FC<PanelComandaActivaProps> = ({
  numeroMesaFormateado,
  folioActual,
  meseroActual,
  mesaConAlerta,
  alertaActivaMesa,
  orderItems,
  itemsPendientes,
  itemsEnviados,
  tieneProductoEntregado,
  subtotal,
  totalArticulos,
  onMarcarAtendida,
  onUpdateQuantity,
  onEditNote,
  onRemoveItem,
  onEnviarACocina,
  onCobrar,
  onCancelarMesa,
}) => {
  const esPedidoListo = alertaActivaMesa?.tipo === 'cocina';
  const esCancelacionCocina = alertaActivaMesa?.tipo === 'cocina-cancelacion';

  return (
    <aside
      className={`w-full lg:w-[380px] bg-white rounded-2xl shadow-sm flex flex-col justify-between overflow-hidden shrink-0 transition-all ${
        mesaConAlerta
          ? esCancelacionCocina
            ? 'border-2 border-[#D97706] ring-2 ring-[#FDE68A]'
            : esPedidoListo
              ? 'border-2 border-[#059669] ring-2 ring-[#A7F3D0]'
              : 'border-2 border-[#D32F2F] ring-2 ring-[#FECACA]'
          : 'border border-[#E5DCD3]'
      }`}
    >
      <div>
        <div
          className={`text-white p-4 transition-colors ${
            mesaConAlerta
              ? esCancelacionCocina
                ? 'bg-[#D97706]'
                : esPedidoListo
                  ? 'bg-[#059669]'
                  : 'bg-[#B71C1C]'
              : 'bg-[#7B3F00]'
          }`}
        >
          <div className="flex items-center justify-between pb-1">
            <span
              className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded ${
                mesaConAlerta
                  ? esCancelacionCocina
                    ? 'bg-white text-[#B45309]'
                    : esPedidoListo
                      ? 'bg-white text-[#047857]'
                      : 'bg-white text-[#B71C1C]'
                  : 'text-amber-300 bg-[#5E2F00]'
              }`}
            >
              MESA {numeroMesaFormateado}
            </span>
            <span className="text-[10px] font-medium text-stone-300">#{folioActual}-KDS</span>
          </div>

          <h2 className="text-base font-black text-white tracking-tight mt-1">Comanda Activa</h2>
          <p className="text-xs text-stone-300 mt-0.5">Mesero: {meseroActual}</p>

          {mesaConAlerta && (
            <div className="mt-2.5 px-2.5 py-2 rounded-xl bg-white/15 border border-white/25 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-white">
                  {esPedidoListo || esCancelacionCocina ? (
                    <ChefHat className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Bell className="w-3.5 h-3.5 animate-bounce shrink-0" />
                  )}
                  <span>
                    {esCancelacionCocina
                      ? 'Producto cancelado en cocina'
                      : esPedidoListo
                        ? 'Pedido listo en cocina'
                        : 'Llamado activo en mesa'}
                  </span>
                </span>
                {(esPedidoListo || esCancelacionCocina) && alertaActivaMesa?.message && (
                  <p className="text-[10px] text-white/90 mt-0.5 leading-snug">
                    {alertaActivaMesa.message}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onMarcarAtendida}
                className={`px-2.5 py-1 rounded-lg bg-white text-[10px] font-black transition-colors shrink-0 ${
                  esCancelacionCocina
                    ? 'text-[#B45309] hover:bg-amber-50'
                    : esPedidoListo
                      ? 'text-[#047857] hover:bg-emerald-50'
                      : 'text-[#B71C1C] hover:bg-rose-50'
                }`}
              >
                {esCancelacionCocina ? 'Enterado' : esPedidoListo ? 'Entregar' : 'Atender'}
              </button>
            </div>
          )}
        </div>

        <div className="p-4 space-y-4 max-h-[calc(100vh-420px)] overflow-y-auto">
          {orderItems.length === 0 ? (
            <div className="py-10 text-center space-y-1.5">
              <p className="text-xs font-bold text-[#1E110A]">
                Sin productos en Mesa {numeroMesaFormateado}
              </p>
              <p className="text-[11px] text-[#8C7D73]">
                Selecciona platillos o bebidas del menú para armar la comanda.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#8B4513]">
                    Por enviar a cocina
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-[#8B4513] border border-amber-200">
                    {itemsPendientes.reduce((acc, i) => acc + i.quantity, 0)} pend.
                  </span>
                </div>

                {itemsPendientes.length === 0 ? (
                  <div className="py-3 px-3 rounded-xl bg-[#FAF8F5] border border-dashed border-[#D5C7BA] text-center text-[11px] text-[#8C7D73]">
                    Sin productos pendientes. Agrega nuevos platillos del menú para enviar otra orden.
                  </div>
                ) : (
                  <div className="divide-y divide-[#F5EFEB]">
                    {itemsPendientes.map((item) => (
                      <div key={item.id} className="py-3 first:pt-1 last:pb-0 space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2">
                            <span className="w-5 h-5 rounded bg-[#7B3F00] text-white font-black text-xs flex items-center justify-center shrink-0 mt-0.5">
                              {item.quantity}
                            </span>
                            <div>
                              <h4 className="text-xs font-bold text-[#1E110A] leading-tight">
                                {item.name}
                              </h4>
                              {item.selectedOption && (
                                <p className="text-[11px] font-semibold text-[#8B4513] mt-0.5">
                                  Opción: {item.selectedOption}
                                </p>
                              )}
                              {item.notes && (
                                <p className="text-[11px] text-[#8C7D73] mt-0.5">
                                  Nota: {item.notes}
                                </p>
                              )}
                            </div>
                          </div>

                          <span className="font-extrabold text-[#1E110A] text-xs shrink-0">
                            ${(item.price * item.quantity).toFixed(2)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between pl-7">
                          <div className="flex items-center gap-1.5 bg-[#FAF8F5] border border-[#E5DCD3] rounded-lg px-1.5 py-0.5">
                            <button
                              type="button"
                              onClick={() => onUpdateQuantity(item.id, -1)}
                              className="text-[#8C7D73] hover:text-[#1E110A]"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="text-xs font-bold text-[#1E110A] w-4 text-center">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQuantity(item.id, 1)}
                              className="text-[#8C7D73] hover:text-[#1E110A]"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => onEditNote(item)}
                              className="flex items-center gap-1 text-[11px] font-bold text-[#8B4513] hover:text-[#DF7B1B]"
                            >
                              <MessageSquarePlus className="w-3 h-3" />
                              <span>{item.notes ? 'Editar nota' : '+ Nota'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => onRemoveItem(item.id)}
                              className="flex items-center gap-1 text-[11px] font-bold text-[#DC2626] hover:text-[#B91C1C]"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Quitar</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {itemsEnviados.length > 0 && (
                <div className="pt-3 border-t border-dashed border-[#D5C7BA] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-wider text-[#059669] flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Enviados a cocina</span>
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E6F7F0] text-[#059669] border border-[#A7F3D0]">
                      {itemsEnviados.reduce((acc, i) => acc + i.quantity, 0)} en cuenta
                    </span>
                  </div>

                  <div className="rounded-xl bg-[#FAF8F5] border border-[#E5DCD3] divide-y divide-[#EDE4DC] px-3 py-1 opacity-85">
                    {itemsEnviados.map((item) => (
                      <div key={item.id} className="py-2 flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2">
                          <span className="w-5 h-5 rounded bg-[#059669]/15 text-[#059669] font-black text-xs flex items-center justify-center shrink-0 mt-0.5">
                            {item.quantity}
                          </span>
                          <div>
                            <h4 className="text-xs font-semibold text-[#5C4E45] leading-tight">
                              {item.name}
                            </h4>
                            {item.selectedOption && (
                              <p className="text-[10px] text-[#8C7D73] mt-0.5">
                                Opción: {item.selectedOption}
                              </p>
                            )}
                            {item.notes && (
                              <p className="text-[10px] text-[#8C7D73] mt-0.5">
                                Nota: {item.notes}
                              </p>
                            )}
                          </div>
                        </div>

                        <span className="font-bold text-[#5C4E45] text-xs shrink-0">
                          ${(item.price * item.quantity).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <div className="p-4 bg-[#FAF8F5] border-t border-[#E5DCD3] space-y-3">
        <div className="space-y-1 text-xs text-[#786B63]">
          <div className="flex justify-between">
            <span>Artículos en cuenta ({totalArticulos}):</span>
            <span className="font-semibold text-[#1E110A]">${subtotal.toFixed(2)} MXN</span>
          </div>
          <div className="flex justify-between text-base font-black text-[#1E110A] pt-2 border-t border-[#E5DCD3]">
            <span>Total a Pagar:</span>
            <span className="text-xl text-[#7B3F00]">
              ${subtotal.toFixed(2)}{' '}
              <span className="text-xs font-bold text-[#786B63]">MXN</span>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={itemsPendientes.length === 0}
            onClick={onEnviarACocina}
            className={`py-3 rounded-xl font-black text-xs shadow-md transition-all flex items-center justify-center gap-1.5 active:scale-98 ${
              itemsPendientes.length === 0 && itemsEnviados.length > 0
                ? 'bg-[#E6F7F0] text-[#059669] border border-[#A7F3D0] cursor-not-allowed shadow-none'
                : 'bg-[#9E5416] hover:bg-[#86440E] disabled:opacity-50 text-white'
            }`}
          >
            {itemsPendientes.length === 0 && itemsEnviados.length > 0 ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Todo enviado</span>
              </>
            ) : (
              <span>▷ Enviar a Cocina</span>
            )}
          </button>

          <button
            type="button"
            disabled={!tieneProductoEntregado}
            title={
              tieneProductoEntregado
                ? 'Ir a cobro rápido'
                : 'Disponible hasta que se entregue al menos un producto de cocina'
            }
            onClick={onCobrar}
            className="py-3 bg-[#8B4513] hover:bg-[#72380F] disabled:opacity-45 disabled:cursor-not-allowed text-white rounded-xl font-black text-xs shadow-md transition-all flex items-center justify-center gap-1.5 active:scale-98"
          >
            <CreditCard className="w-4 h-4" />
            <span>Cobrar</span>
          </button>
        </div>

        <div className="pt-1">
          <button
            type="button"
            onClick={onCancelarMesa}
            className="w-full py-2 px-3 bg-[#FFF5F5] hover:bg-[#FEE2E2] border border-[#FECACA] rounded-xl text-xs font-bold text-[#DC2626] flex items-center justify-center gap-1.5 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
            <span>Cancelar mesa</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
