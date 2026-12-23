import React from 'react';
import { Bell, Check, ChefHat, Coffee, UtensilsCrossed, XCircle } from 'lucide-react';
import { BarAlert, Mesa } from '../../models';
import { TableInfo } from '../../types';
import { formatDecimal } from '../../utils/formatters';

interface MesaCardProps {
  table: TableInfo;
  alertaMesa?: BarAlert;
  fueAtendida: boolean;
  onOpenComanda: (tableId: string) => void;
  onCobrar: (tableId: string) => void;
  onMarcarAtendida: (tableId: string) => void;
  onCancelarMesa: (tableId: string) => void;
}

export const MesaCard: React.FC<MesaCardProps> = ({
  table,
  alertaMesa,
  fueAtendida,
  onOpenComanda,
  onCobrar,
  onMarcarAtendida,
  onCancelarMesa,
}) => {
  const mesaModel = new Mesa(table);
  const libre = mesaModel.isLibre();
  const totalMesa = mesaModel.getOrderTotal();
  const puedeCobrar = mesaModel.canCharge();
  const tieneProductoEntregado = mesaModel.hasDeliveredItems();
  const stLower = (table.status || '').toLowerCase();
  const enCancelacion = stLower.includes('cancelaci');
  const enPreparacion = stLower.includes('preparaci');

  if (alertaMesa) {
    const esPedidoListo = alertaMesa.tipo === 'cocina';
    const esCancelacionCocina = alertaMesa.tipo === 'cocina-cancelacion';

    return (
      <div
        className={`bg-white rounded-2xl p-5 flex flex-col justify-between shadow-2xs transition-all border-2 ${
          esCancelacionCocina
            ? 'border-[#D97706]'
            : esPedidoListo
              ? 'border-[#059669]'
              : 'border-[#D32F2F]'
        }`}
      >
        <div>
          <div className="flex items-start justify-between">
            <div>
              <h3
                className={`text-xl font-black leading-tight ${
                  esCancelacionCocina
                    ? 'text-[#D97706]'
                    : esPedidoListo
                      ? 'text-[#059669]'
                      : 'text-[#D32F2F]'
                }`}
              >
                {table.id}
              </h3>
              <span className="text-[11px] text-[#8C7D73] font-medium">
                Capacidad: {table.capacity} personas
              </span>
            </div>
            <span
              className={`text-[10px] font-black px-2.5 py-0.5 rounded-md uppercase ${
                esCancelacionCocina
                  ? 'bg-[#D97706] text-white'
                  : esPedidoListo
                    ? 'bg-[#059669] text-white'
                    : 'bg-[#3A1F13] text-white'
              }`}
            >
              {esCancelacionCocina ? 'Sin ingredientes' : esPedidoListo ? 'Pedido listo' : 'Atender'}
            </span>
          </div>

          <div className="py-5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-black text-[#1E110A]">
              {esPedidoListo || esCancelacionCocina ? (
                <ChefHat
                  className={`w-4 h-4 ${
                    esCancelacionCocina ? 'text-[#D97706]' : 'text-[#059669]'
                  }`}
                />
              ) : (
                <Bell className="w-3.5 h-3.5 text-[#D32F2F] animate-bounce" />
              )}
              <span>
                {esCancelacionCocina
                  ? 'Producto cancelado en cocina'
                  : esPedidoListo
                    ? 'Pedido listo para llevar a mesa'
                    : 'Llamado de mesa activo'}
              </span>
            </div>
            <p className="text-xs text-[#8C7D73]">
              {(esPedidoListo || esCancelacionCocina) && alertaMesa.message ? (
                <span
                  className={
                    esCancelacionCocina ? 'text-[#92400E] font-medium' : 'text-[#065F46] font-medium'
                  }
                >
                  {alertaMesa.message}
                </span>
              ) : (
                <span>{alertaMesa.message || 'El cliente solicita atención en esta mesa'}</span>
              )}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-2">
          <button
            type="button"
            onClick={() => onMarcarAtendida(table.id)}
            className={`py-2.5 px-2 text-white rounded-xl text-xs font-bold shadow-xs transition-colors text-center ${
              esCancelacionCocina
                ? 'bg-[#D97706] hover:bg-[#B45309]'
                : esPedidoListo
                  ? 'bg-[#059669] hover:bg-[#047857]'
                  : 'bg-[#D32F2F] hover:bg-[#B71C1C]'
            }`}
          >
            {esCancelacionCocina ? 'Enterado' : esPedidoListo ? 'Entregar a mesa' : 'Atender llamado'}
          </button>
          <button
            type="button"
            onClick={() => onOpenComanda(table.id)}
            className="py-2.5 px-2 bg-white hover:bg-stone-50 border border-[#D5C7BA] text-[#1E110A] rounded-xl text-xs font-bold text-center"
          >
            Abrir comanda
          </button>
        </div>
        <button
          type="button"
          onClick={() => onCancelarMesa(table.id)}
          className="mt-2 w-full py-2 px-2 bg-[#FFF5F5] hover:bg-[#FEE2E2] border border-[#FECACA] text-[#DC2626] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
        >
          <XCircle className="w-3.5 h-3.5" />
          <span>Cancelar mesa</span>
        </button>
      </div>
    );
  }

  if (libre) {
    return (
      <div className="bg-[#FAF8F5] rounded-2xl border border-[#E5DCD3] p-5 flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-xl font-black text-[#1E110A] leading-tight">{table.id}</h3>
              <span className="text-[11px] text-[#8C7D73] font-medium">
                Capacidad: {table.capacity} personas
              </span>
            </div>
            <span className="bg-[#E6F7F0] text-[#059669] text-[10px] font-bold px-2 py-0.5 rounded-md border border-[#A7F3D0]">
              Limpia
            </span>
          </div>

          <div className="py-5 space-y-1">
            <p className="text-xs font-bold text-[#1E110A] flex items-center gap-1">
              <Check className="w-3.5 h-3.5 text-[#059669]" />
              <span>Disponible / Libre</span>
            </p>
            <p className="text-[11px] text-[#8C7D73]">Lista para tomar orden</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpenComanda(table.id)}
          className="w-full py-2.5 bg-white hover:bg-amber-50/60 text-[#1E110A] border border-[#D5C7BA] hover:border-[#DF7B1B] rounded-xl text-xs font-bold text-center transition-colors shadow-2xs"
        >
          Abrir comanda
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl p-5 flex flex-col justify-between shadow-2xs border border-[#E5DCD3]">
      <div>
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-xl font-black text-[#1E110A] leading-tight">{table.id}</h3>
            <span className="text-[11px] text-[#8C7D73] font-medium">
              Capacidad: {table.capacity} personas
            </span>
          </div>
          {enCancelacion ? (
            <span className="bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] text-[10px] font-bold px-2 py-0.5 rounded-md">
              Cancelado
            </span>
          ) : enPreparacion ? (
            <span className="bg-[#FAF8F5] border border-[#E5DCD3] text-[#786B63] text-[10px] font-bold px-2 py-0.5 rounded-md">
              KDS
            </span>
          ) : fueAtendida ? (
            <span className="bg-[#E6F7F0] text-[#059669] border border-[#A7F3D0] text-[10px] font-black px-2.5 py-0.5 rounded-md uppercase">
              Atendida
            </span>
          ) : (
            <span className="bg-[#FAF8F5] border border-[#E5DCD3] text-[#786B63] text-[10px] font-bold px-2 py-0.5 rounded-md">
              Activa
            </span>
          )}
        </div>

        <div className="py-4 space-y-1">
          {enCancelacion ? (
            <p className="text-xs text-[#B45309] flex items-center gap-1 font-semibold">
              <UtensilsCrossed className="w-3.5 h-3.5 text-[#D97706]" />
              <span>Tomando comanda por cancelación</span>
            </p>
          ) : enPreparacion ? (
            <p className="text-xs text-[#786B63] flex items-center gap-1 font-medium">
              <ChefHat className="w-3.5 h-3.5 text-amber-600" />
              <span>En Preparación</span>
            </p>
          ) : tieneProductoEntregado ? (
            <p className="text-xs text-[#786B63] flex items-center gap-1 font-medium">
              <Coffee className="w-3.5 h-3.5 text-[#8B4513]" />
              <span>En Consumo</span>
            </p>
          ) : (
            <p className="text-xs text-[#786B63] flex items-center gap-1 font-medium">
              <UtensilsCrossed className="w-3.5 h-3.5 text-[#DF7B1B]" />
              <span>Tomando Comanda</span>
            </p>
          )}

          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-black text-[#1E110A]">
              ${formatDecimal(totalMesa)}
            </span>
            <span className="text-[10px] text-[#8C7D73] font-bold">MXN</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 pt-2">
        <button
          type="button"
          onClick={() => onOpenComanda(table.id)}
          className="py-2 px-2 bg-white hover:bg-stone-50 border border-[#D5C7BA] text-[#1E110A] rounded-xl text-xs font-bold text-center"
        >
          Ver comanda
        </button>
        <button
          type="button"
          disabled={!puedeCobrar}
          title={
            puedeCobrar
              ? 'Cobrar mesa'
              : 'Envía al menos un producto a cocina para poder cobrar'
          }
          onClick={() => onCobrar(table.id)}
          className="py-2 px-2 bg-[#8B4513] hover:bg-[#72380F] disabled:opacity-45 disabled:cursor-not-allowed text-white rounded-xl text-xs font-bold text-center shadow-xs"
        >
          Cobrar
        </button>
      </div>
      <button
        type="button"
        onClick={() => onCancelarMesa(table.id)}
        className="mt-2 w-full py-2 px-2 bg-[#FFF5F5] hover:bg-[#FEE2E2] border border-[#FECACA] text-[#DC2626] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
      >
        <XCircle className="w-3.5 h-3.5" />
        <span>Cancelar mesa</span>
      </button>
    </div>
  );
};
