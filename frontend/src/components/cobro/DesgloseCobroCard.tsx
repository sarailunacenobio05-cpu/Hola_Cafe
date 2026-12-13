import React from 'react';
import { PROPINAS_PRESETS } from '../../constants';
import { formatMXN } from '../../utils/formatters';

export interface CobroTotalesCents {
  subtotalOriginal: number;
  ahorroProductos: number;
  subtotal: number;
  descuento: number;
  base: number;
  propina: number;
  redondeoPotencial: number;
  redondeo: number;
  total: number;
}

interface DesgloseCobroCardProps {
  totales: CobroTotalesCents;
  descuentoPct: number;
  propinaPct: number;
  etiquetaPropina: string;
  esPropinaPersonalizada: boolean;
  propinaPersonalizadaMonto: string;
  redondear: boolean;
  bloqueado: boolean;
  onSelectPropinaPct: (pct: number) => void;
  onEnablePropinaPersonalizada: () => void;
  onChangePropinaPersonalizada: (val: string) => void;
  onToggleRedondeo: () => void;
}

const fmtCents = (cents: number) => formatMXN(cents / 100);

export const DesgloseCobroCard: React.FC<DesgloseCobroCardProps> = ({
  totales,
  descuentoPct,
  propinaPct,
  etiquetaPropina,
  esPropinaPersonalizada,
  propinaPersonalizadaMonto,
  redondear,
  bloqueado,
  onSelectPropinaPct,
  onEnablePropinaPersonalizada,
  onChangePropinaPersonalizada,
  onToggleRedondeo,
}) => {
  return (
    <section className="bg-white border border-[#E5DCD3] rounded-2xl p-5 space-y-4 shadow-2xs">
      <div className="flex items-center justify-between pb-3 border-b border-[#F5EFEB]">
        <h3 className="text-sm font-black">Desglose de Comanda</h3>
        <span className="text-[10px] font-bold text-[#8C7D73] bg-[#FAF8F5] border border-[#E5DCD3] px-2 py-0.5 rounded-md">
          Moneda: MXN ($)
        </span>
      </div>

      <div className="space-y-1.5 text-xs">
        {totales.ahorroProductos > 0 && (
          <>
            <div className="flex justify-between">
              <span className="text-[#786B63]">Subtotal (precio de carta)</span>
              <span className="font-semibold text-[#8C7D73] line-through">
                {fmtCents(totales.subtotalOriginal)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#059669] font-semibold">Descuento en productos</span>
              <span className="font-bold text-[#059669]">−{fmtCents(totales.ahorroProductos)}</span>
            </div>
          </>
        )}
        <div className="flex justify-between">
          <span className="text-[#786B63]">Subtotal Alimentos &amp; Bebidas</span>
          <span className="font-bold">{fmtCents(totales.subtotal)}</span>
        </div>
        {descuentoPct > 0 && (
          <div className="flex justify-between">
            <span className="text-[#786B63]">Descuento general ({descuentoPct}%)</span>
            <span className="font-bold text-[#D32F2F]">−{fmtCents(totales.descuento)}</span>
          </div>
        )}
        <div className="flex justify-between">
          <span className="text-[#786B63]">{etiquetaPropina}</span>
          <span className="font-bold">{fmtCents(totales.propina)}</span>
        </div>
        {totales.redondeo > 0 && (
          <div className="flex justify-between">
            <span className="text-[#059669] font-semibold">Redondeo</span>
            <span className="font-bold text-[#059669]">+{fmtCents(totales.redondeo)}</span>
          </div>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold">Seleccionar Propina:</span>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {PROPINAS_PRESETS.map((pct) => (
            <button
              key={pct}
              type="button"
              onClick={() => onSelectPropinaPct(pct)}
              disabled={bloqueado}
              className={`py-2.5 px-1 rounded-xl text-center border transition-all disabled:opacity-60 ${
                !esPropinaPersonalizada && propinaPct === pct
                  ? 'bg-[#8B4513] text-white border-[#8B4513] shadow-xs'
                  : 'bg-[#FAF8F5] border-[#E5DCD3] hover:bg-white hover:border-[#D5C7BA]'
              }`}
            >
              <span className="block text-sm font-black">{pct}%</span>
              <span
                className={`block text-[10px] font-semibold ${
                  !esPropinaPersonalizada && propinaPct === pct
                    ? 'text-amber-200'
                    : 'text-[#8C7D73]'
                }`}
              >
                {fmtCents(Math.round((totales.base * pct) / 100))}
              </span>
            </button>
          ))}

          <button
            type="button"
            onClick={onEnablePropinaPersonalizada}
            disabled={bloqueado}
            className={`py-2.5 px-1 rounded-xl text-center border transition-all disabled:opacity-60 ${
              esPropinaPersonalizada
                ? 'bg-[#8B4513] text-white border-[#8B4513] shadow-xs'
                : 'bg-[#FAF8F5] border-[#E5DCD3] hover:bg-white hover:border-[#D5C7BA]'
            }`}
          >
            <span className="block text-xs font-black leading-tight">Otra</span>
            <span
              className={`block text-[10px] font-semibold mt-0.5 ${
                esPropinaPersonalizada ? 'text-amber-200' : 'text-[#8C7D73]'
              }`}
            >
              Monto $
            </span>
          </button>
        </div>

        {esPropinaPersonalizada && (
          <div className="mt-2.5 flex items-center gap-2 bg-[#FAF8F5] border border-[#D5C7BA] rounded-xl px-3 py-2 focus-within:border-[#8B4513] focus-within:bg-white">
            <span className="text-xs font-bold text-[#6E5A4E]">Propina en pesos ($):</span>
            <input
              type="number"
              min="0"
              step="1"
              disabled={bloqueado}
              placeholder="0.00"
              value={propinaPersonalizadaMonto}
              onChange={(e) => onChangePropinaPersonalizada(e.target.value)}
              className="flex-1 bg-transparent text-right text-sm font-black text-[#1E110A] outline-none"
            />
          </div>
        )}
      </div>

      <button
        type="button"
        disabled={bloqueado || totales.redondeoPotencial === 0}
        onClick={onToggleRedondeo}
        className={`w-full px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-3 transition-all disabled:opacity-55 disabled:cursor-not-allowed ${
          redondear && totales.redondeoPotencial > 0
            ? 'bg-[#ECFDF5] border-[#6EE7B7] text-[#065F46]'
            : 'bg-[#FAF8F5] border-[#E5DCD3] text-[#1E110A] hover:border-[#D5C7BA]'
        }`}
      >
        <div className="text-left">
          <span className="block text-xs font-extrabold">Redondear centavos</span>
          <span className="block text-[10px] text-[#786B63] font-medium">
            {totales.redondeoPotencial > 0
              ? `Sube +${fmtCents(totales.redondeoPotencial)} para cerrar en ${fmtCents(
                  totales.base + totales.propina + totales.redondeoPotencial,
                )}`
              : 'El total actual ya es un número entero'}
          </span>
        </div>
        <span
          className={`px-2.5 py-1 rounded-lg text-[11px] font-black shrink-0 ${
            redondear && totales.redondeoPotencial > 0
              ? 'bg-[#059669] text-white'
              : 'bg-white border border-[#D5C7BA] text-[#6E5A4E]'
          }`}
        >
          {redondear && totales.redondeoPotencial > 0 ? 'Activado' : 'Redondear'}
        </span>
      </button>

      <div
        className="bg-[#FAF8F5] border border-[#E5DCD3] rounded-2xl p-4 flex items-center justify-between"
        aria-live="polite"
      >
        <div>
          <span className="text-xs font-black block uppercase tracking-wide">Total a cobrar</span>
          <span className="text-[11px] text-[#8C7D73] font-medium">
            Precios finales + Propina
          </span>
        </div>
        <div className="text-right">
          <span className="text-3xl font-black text-[#7B3F00] leading-none block">
            {fmtCents(totales.total)}
          </span>
          <span className="text-[10px] text-[#8C7D73] font-bold uppercase tracking-wider">
            Pesos Mexicanos
          </span>
        </div>
      </div>
    </section>
  );
};
