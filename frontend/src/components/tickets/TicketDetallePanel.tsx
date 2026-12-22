import React from 'react';
import { Check, Printer, ReceiptText } from 'lucide-react';
import { TicketLinea } from '../../models';
import { formatMXN } from '../../utils/formatters';

export type MetodoPagoTicket = 'Efectivo' | 'Tarjeta' | 'Transferencia';
export type EstadoTicket = 'Pagado' | 'Cancelado';

export interface TicketDiaItem {
  id: string;
  folio: string;
  hora: string;
  fechaCorta?: string;
  corteId?: string;
  pago: MetodoPagoTicket;
  estado: EstadoTicket;
  mesa: string;
  mesero: string;
  personas: number;
  lineas: TicketLinea[];
  subtotal: number;
  descuento: number;
  propina: number;
  redondeo: number;
  total: number;
  montoCorte: number;
}

interface TicketDetallePanelProps {
  ticket: TicketDiaItem;
  fechaCorta: string;
  revisado: boolean;
  bloqueado: boolean;
  badgeClase: string;
  showReviewButton?: boolean;
  onAlternar: () => void;
  onImprimir: () => void;
}

export const TicketDetallePanel: React.FC<TicketDetallePanelProps> = ({
  ticket,
  fechaCorta,
  revisado,
  bloqueado,
  badgeClase,
  showReviewButton = true,
  onAlternar,
  onImprimir,
}) => {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-wider text-[#8C7D73]">
          Detalle del ticket
        </span>
        <button
          type="button"
          onClick={onImprimir}
          title="Imprimir copia"
          className="w-8 h-8 rounded-lg border border-[#E5DCD3] hover:bg-stone-50 flex items-center justify-center"
        >
          <Printer className="w-4 h-4 text-[#6E5A4E]" />
        </button>
      </div>

      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-2xl font-black flex items-center gap-2">
            <ReceiptText className="w-5 h-5 text-[#DF7B1B]" />
            {ticket.folio}
          </h3>
          <p className="text-[11px] text-[#8C7D73] mt-0.5">
            {ticket.fechaCorta || fechaCorta} · {ticket.hora} h
            {ticket.corteId ? ` · Corte ${ticket.corteId}` : ' · Sin corte de caja'}
          </p>
        </div>
        <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${badgeClase}`}>
          {ticket.estado}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs">
        <div>
          <span className="block text-[10px] text-[#8C7D73] font-semibold">Mesa</span>
          <span className="font-black">{ticket.mesa}</span>
        </div>
        <div>
          <span className="block text-[10px] text-[#8C7D73] font-semibold">Atendió</span>
          <span className="font-black">{ticket.mesero}</span>
        </div>
      </div>

      <div className="flex items-center justify-between bg-[#FAF8F5] border border-[#E5DCD3] rounded-xl px-3.5 py-2.5 text-xs">
        <span className="text-[#786B63]">Forma de pago</span>
        <span className="font-black">{ticket.pago}</span>
      </div>

      <div>
        <div className="flex justify-between text-[10px] font-bold uppercase tracking-wider text-[#8C7D73] pb-2 border-b border-[#F0E8E0]">
          <span>Cant. / Concepto</span>
          <span>Importe</span>
        </div>
        <ul className="divide-y divide-[#F5EFEB]">
          {ticket.lineas.map((l, i) => (
            <li key={i} className="py-2.5 flex justify-between gap-3 text-xs">
              <div className="min-w-0">
                <p className="font-bold truncate">
                  {l.cantidad} × {l.nombre}
                </p>
                <p className="text-[10px] text-[#A8988D]">{formatMXN(l.precioUnitario)} c/u</p>
              </div>
              <span className="font-black shrink-0">
                {formatMXN(l.cantidad * l.precioUnitario)}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="border-t border-dashed border-[#D5C7BA] pt-3 space-y-1.5 text-xs">
        <div className="flex justify-between text-[#786B63]">
          <span>Subtotal</span>
          <span className="font-semibold text-[#1E110A]">{formatMXN(ticket.subtotal)}</span>
        </div>
        {ticket.descuento > 0 && (
          <div className="flex justify-between text-[#059669]">
            <span>Descuento</span>
            <span className="font-semibold">-{formatMXN(ticket.descuento)}</span>
          </div>
        )}
        {ticket.redondeo > 0 && (
          <div className="flex justify-between text-[#786B63]">
            <span>Redondeo (incluido en corte)</span>
            <span className="font-semibold text-[#1E110A]">+{formatMXN(ticket.redondeo)}</span>
          </div>
        )}
        {ticket.propina > 0 && (
          <div className="flex justify-between text-[#8C7D73]">
            <span>Propina (no incluida en corte)</span>
            <span className="font-semibold">{formatMXN(ticket.propina)}</span>
          </div>
        )}
        <div className="flex justify-between items-end pt-1.5 border-t border-[#F0E8E0]">
          <span className="text-base font-black">Total corte</span>
          <span
            className={`text-2xl font-black ${
              ticket.estado === 'Cancelado' ? 'line-through text-[#A8988D]' : ''
            }`}
          >
            {formatMXN(ticket.montoCorte)}
          </span>
        </div>
        {ticket.propina > 0 && (
          <div className="flex justify-between text-[11px] text-[#786B63]">
            <span>Total pagado por cliente (con propina)</span>
            <span className="font-bold">{formatMXN(ticket.total)}</span>
          </div>
        )}
        {ticket.estado === 'Cancelado' && (
          <p className="text-[10px] text-[#C62828] font-semibold">
            Ticket cancelado: no se suma a la venta del día.
          </p>
        )}
      </div>

      {showReviewButton && (
        <button
          type="button"
          onClick={onAlternar}
          disabled={bloqueado}
          className={`w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors disabled:cursor-not-allowed ${
            revisado
              ? 'bg-[#E3F4EA] border-[#B7E1C8] text-[#16794A] hover:bg-[#D6EFE0]'
              : 'bg-[#7B3F00] border-[#7B3F00] text-white hover:bg-[#683500]'
          }`}
        >
          <Check className="w-4 h-4" />
          {revisado ? 'Ticket revisado' : 'Marcar como revisado'}
        </button>
      )}
    </div>
  );
};
