import React from 'react';
import { ChevronDown, Percent, Receipt } from 'lucide-react';
import { DESCUENTOS_PRESETS } from '../../constants';
import { formatMXN } from '../../utils/formatters';

export interface CobroItemLine {
  id: number;
  cantidad: number;
  nombre: string;
  precioCents: number;
  precioOriginalCents: number;
  descuentoProductoPct: number;
  modificadores: string[];
  categoria: string;
}

interface ComandaResumenCardProps {
  items: CobroItemLine[];
  lineas: number;
  articulos: number;
  descuentoPct: number;
  menuDescuentoAbierto: boolean;
  bloqueado: boolean;
  onToggleMenuDescuento: () => void;
  onSelectDescuento: (pct: number) => void;
}

const fmtCents = (cents: number) => formatMXN(cents / 100);

export const ComandaResumenCard: React.FC<ComandaResumenCardProps> = ({
  items,
  lineas,
  articulos,
  descuentoPct,
  menuDescuentoAbierto,
  bloqueado,
  onToggleMenuDescuento,
  onSelectDescuento,
}) => {
  return (
    <section className="bg-white border border-[#E5DCD3] rounded-2xl overflow-hidden shadow-2xs">
      <div className="bg-[#7B3F00] text-white px-5 py-3.5 flex items-center justify-between">
        <h2 className="text-base font-black flex items-center gap-2">
          <Receipt className="w-4 h-4 text-amber-300" />
          Comanda Activa
        </h2>
        <span className="text-[11px] font-bold bg-[#5E2F00] text-amber-200 px-2.5 py-1 rounded-md">
          {lineas} Líneas • {articulos} Artículos
        </span>
      </div>

      <ul className="p-4 space-y-2.5">
        {items.map((it) => (
          <li
            key={it.id}
            className="border border-[#E5DCD3] rounded-xl p-3.5 hover:border-[#D5C7BA] transition-colors"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="bg-[#7B3F00] text-white text-xs font-black px-1.5 py-0.5 rounded">
                  {it.cantidad}x
                </span>
                <h3 className="text-sm font-bold">{it.nombre}</h3>
                {it.descuentoProductoPct > 0 && (
                  <span className="bg-[#E6F7F0] text-[#059669] border border-[#A7F3D0] text-[10px] font-black px-1.5 py-0.5 rounded-full">
                    -{it.descuentoProductoPct}%
                  </span>
                )}
              </div>
              <div className="text-right shrink-0">
                {it.descuentoProductoPct > 0 && (
                  <span className="block text-[11px] line-through text-[#A8988D] font-semibold leading-tight">
                    {fmtCents(it.cantidad * it.precioOriginalCents)}
                  </span>
                )}
                <span
                  className={`font-black text-sm ${
                    it.descuentoProductoPct > 0 ? 'text-[#059669]' : ''
                  }`}
                >
                  {fmtCents(it.cantidad * it.precioCents)}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 mt-2 pl-8">
              {it.modificadores.map((m) => (
                <span
                  key={m}
                  className="text-[11px] font-semibold text-[#6E5A4E] bg-[#FAF8F5] border border-[#E5DCD3] px-2 py-0.5 rounded-md"
                >
                  {m}
                </span>
              ))}
            </div>

            <div className="flex items-center justify-between mt-2 pl-8">
              <span className="text-[11px] text-[#A8988D]">
                {it.cantidad > 1
                  ? `Sub: ${fmtCents(it.precioCents)} c/u`
                  : it.descuentoProductoPct > 0
                    ? `Ahorro: ${fmtCents(it.cantidad * (it.precioOriginalCents - it.precioCents))}`
                    : it.categoria}
              </span>
            </div>
          </li>
        ))}
      </ul>

      <div className="px-4 pb-4 relative">
        <button
          type="button"
          onClick={onToggleMenuDescuento}
          disabled={bloqueado}
          className={`w-full py-2.5 px-4 rounded-xl border text-xs font-bold flex items-center justify-between transition-colors disabled:opacity-50 ${
            descuentoPct > 0
              ? 'bg-[#7B3F00] text-white border-[#7B3F00]'
              : 'bg-white border-[#D5C7BA] text-[#1E110A] hover:bg-stone-50'
          }`}
        >
          <span className="flex items-center gap-1.5">
            <Percent className="w-3.5 h-3.5 text-amber-500" />
            <span>
              {descuentoPct > 0
                ? `Descuento aplicado: ${descuentoPct}%`
                : 'Aplicar Descuento (0%)'}
            </span>
          </span>
          <ChevronDown
            className={`w-4 h-4 transition-transform ${menuDescuentoAbierto ? 'rotate-180' : ''}`}
          />
        </button>

        {menuDescuentoAbierto && !bloqueado && (
          <div className="mt-2 bg-white border border-[#D5C7BA] rounded-xl shadow-lg p-1.5 grid grid-cols-5 gap-1.5 animate-in fade-in duration-100">
            {DESCUENTOS_PRESETS.map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => onSelectDescuento(pct)}
                className={`py-2 rounded-lg text-xs font-black transition-all ${
                  descuentoPct === pct
                    ? 'bg-[#8B4513] text-white shadow-xs'
                    : 'bg-[#FAF8F5] text-[#1E110A] hover:bg-[#EFE6DC]'
                }`}
              >
                {pct}%
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
