import React from 'react';
import { CheckCircle2, Info } from 'lucide-react';
import { FONDO_CAJA_BASE } from '../../constants';
import { formatMXN } from '../../utils/formatters';

interface ArqueoCajaPanelProps {
  totalEfectivo: number;
  totalTarjeta: number;
  totalTransferencia: number;
  cuentaEfectivo: number;
  hayCorteRegistrado: boolean;
  efectivoEsperado: number;
  efectivoContado: string;
  hayContado: boolean;
  diferencia: number;
  finalizado: boolean;
  puedeFinalizar: boolean;
  mensajeFinal: string;
  onChangeEfectivoContado: (value: string) => void;
  onFinalizarRevision: () => void;
}

export const ArqueoCajaPanel: React.FC<ArqueoCajaPanelProps> = ({
  totalEfectivo,
  totalTarjeta,
  totalTransferencia,
  cuentaEfectivo,
  hayCorteRegistrado,
  efectivoEsperado,
  efectivoContado,
  hayContado,
  diferencia,
  finalizado,
  puedeFinalizar,
  mensajeFinal,
  onChangeEfectivoContado,
  onFinalizarRevision,
}) => {
  return (
    <section className="bg-white border border-[#E5DCD3] rounded-2xl shadow-2xs overflow-hidden">
      <div className="px-5 pt-5">
        <h2 className="text-base font-black">Conciliación del corte</h2>
        <p className="text-[11px] text-[#8C7D73]">
          Importes en MXN. El ticket cancelado no se suma a la venta.
        </p>
      </div>

      <div className="p-5 grid grid-cols-1 md:grid-cols-[1fr_1fr_1fr_1fr] gap-4 items-stretch">
        <div className="space-y-2 text-xs self-center">
          <div className="flex justify-between">
            <span className="text-[#786B63]">Efectivo</span>
            <span className="font-bold">{formatMXN(totalEfectivo)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#786B63]">Tarjeta</span>
            <span className="font-bold">{formatMXN(totalTarjeta)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#786B63]">Transferencia</span>
            <span className="font-bold">{formatMXN(totalTransferencia)}</span>
          </div>
        </div>

        <div className="border border-[#E5DCD3] rounded-xl p-3.5 min-w-0">
          <span className="block text-[11px] font-semibold text-[#8C7D73]">
            Efectivo esperado
          </span>
          <span className="block text-xl font-black mt-1 truncate">
            {formatMXN(efectivoEsperado)}
          </span>
          <span className="text-[10px] text-[#8C7D73]">
            {hayCorteRegistrado
              ? `Fondo ${formatMXN(FONDO_CAJA_BASE)} + ${cuentaEfectivo} ventas`
              : 'Sin corte registrado'}
          </span>
        </div>

        <div
          className={`border border-[#E5DCD3] rounded-xl p-3.5 min-w-0 ${
            !hayCorteRegistrado ? 'opacity-65' : ''
          }`}
        >
          <label className="block text-[11px] font-semibold text-[#8C7D73]">
            Efectivo contado
          </label>
          <div
            className={`mt-1 flex items-center border rounded-lg px-2.5 ${
              !hayCorteRegistrado || finalizado
                ? 'border-[#E5DCD3] bg-[#F3EFEA]'
                : 'border-[#D5C7BA] bg-[#FAF8F5] focus-within:border-[#DF7B1B] focus-within:bg-white'
            }`}
          >
            <span className="text-sm font-black text-[#8C7D73]">$</span>
            <input
              inputMode="decimal"
              value={hayCorteRegistrado ? efectivoContado : ''}
              disabled={finalizado || !hayCorteRegistrado}
              onChange={(e) => onChangeEfectivoContado(e.target.value)}
              placeholder="0.00"
              maxLength={12}
              title={
                !hayCorteRegistrado
                  ? 'Disponible cuando se registre un corte de caja'
                  : 'Máximo $100,000,000.00'
              }
              className="w-full min-w-0 bg-transparent outline-none text-lg font-black py-1 pl-1 disabled:cursor-not-allowed"
            />
          </div>
          <span className="text-[10px] text-[#8C7D73]">
            {!hayCorteRegistrado ? 'Disponible al registrar un corte' : 'Máx. $100,000,000.00'}
          </span>
        </div>

        <div
          className={`rounded-xl p-3.5 border min-w-0 ${
            !hayContado
              ? 'border-[#E5DCD3]'
              : diferencia === 0
                ? 'border-[#B7E1C8] bg-[#F1FAF4]'
                : diferencia < 0
                  ? 'border-[#F5C2C2] bg-[#FDF3F3]'
                  : 'border-[#F6D3A6] bg-[#FFF8EE]'
          }`}
        >
          <span className="block text-[11px] font-semibold text-[#8C7D73]">Diferencia</span>
          <span
            className={`block text-xl font-black mt-1 truncate ${
              !hayContado
                ? 'text-[#A8988D]'
                : diferencia === 0
                  ? 'text-[#16794A]'
                  : diferencia < 0
                    ? 'text-[#C2410C]'
                    : 'text-[#B45309]'
            }`}
            title={
              !hayContado
                ? undefined
                : `${diferencia > 0 ? '+' : diferencia < 0 ? '−' : ''}${formatMXN(
                    Math.abs(diferencia),
                  )}`
            }
          >
            {!hayContado
              ? '—'
              : `${diferencia > 0 ? '+' : diferencia < 0 ? '−' : ''}${formatMXN(
                  Math.abs(diferencia),
                )}`}
          </span>
          <span className="text-[10px] text-[#8C7D73]">
            {!hayCorteRegistrado
              ? 'Sin corte por conciliar'
              : !hayContado
                ? 'Captura el conteo'
                : diferencia === 0
                  ? 'La caja cuadra'
                  : diferencia < 0
                    ? 'Faltante de efectivo'
                    : 'Sobrante de efectivo'}
          </span>
        </div>
      </div>

      <div className="px-5 py-3.5 border-t border-[#E5DCD3] bg-[#FAF8F5] flex flex-wrap items-center justify-between gap-3">
        <span className="text-[11px] text-[#786B63] flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5 text-[#DF7B1B]" />
          {mensajeFinal}
        </span>
        <button
          type="button"
          onClick={onFinalizarRevision}
          disabled={!puedeFinalizar}
          className={`px-5 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 ${
            finalizado
              ? 'bg-[#E3F4EA] text-[#16794A] cursor-default'
              : 'bg-[#7B3F00] hover:bg-[#683500] text-white shadow-sm disabled:bg-[#E7DDD3] disabled:text-[#A8988D] disabled:shadow-none disabled:cursor-not-allowed'
          }`}
        >
          {finalizado && <CheckCircle2 className="w-4 h-4" />}
          {finalizado ? 'Revisión finalizada' : 'Finalizar revisión'}
        </button>
      </div>
    </section>
  );
};
