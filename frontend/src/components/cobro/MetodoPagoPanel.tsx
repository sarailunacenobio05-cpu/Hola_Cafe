import React from 'react';
import { Banknote, Check, CreditCard, QrCode } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ReceiptPrinter, type ReceiptPrinterStage } from '../ui/ReceiptPrinter';
import logoImg from '../../img/logo.png';
import { formatMXN } from '../../utils/formatters';
import { CobroItemLine } from './ComandaResumenCard';
import { CobroTotalesCents } from './DesgloseCobroCard';

export type MetodoId = 'terminal' | 'efectivo' | 'qr';

export const METODOS_COBRO: {
  id: MetodoId;
  titulo: string;
  detalle: string;
  icon: React.ElementType;
  color: string;
}[] = [
  {
    id: 'terminal',
    titulo: 'Terminal Bancaria',
    detalle: 'Tarjeta de débito o crédito',
    icon: CreditCard,
    color: 'text-[#8B4513]',
  },
  {
    id: 'efectivo',
    titulo: 'Efectivo en Mesa',
    detalle: 'Caja / Monedero',
    icon: Banknote,
    color: 'text-[#059669]',
  },
  {
    id: 'qr',
    titulo: 'Transferencia QR / CoDi',
    detalle: 'Instantáneo',
    icon: QrCode,
    color: 'text-[#0284C7]',
  },
];

interface MetodoPagoPanelProps {
  pagoActivo: boolean;
  bloqueado: boolean;
  metodo: MetodoId;
  metodoTitulo: string;
  printerStage: ReceiptPrinterStage;
  mesa: string;
  ticket: number;
  mesero: string;
  fechaPago: string;
  items: CobroItemLine[];
  totales: CobroTotalesCents;
  descuentoPct: number;
  etiquetaPropina: string;
  onSelectMetodo: (id: MetodoId) => void;
}

const fmtCents = (cents: number) => formatMXN(cents / 100);

export const MetodoPagoPanel: React.FC<MetodoPagoPanelProps> = ({
  pagoActivo,
  bloqueado,
  metodo,
  metodoTitulo,
  printerStage,
  mesa,
  ticket,
  mesero,
  fechaPago,
  items,
  totales,
  descuentoPct,
  etiquetaPropina,
  onSelectMetodo,
}) => {
  return (
    <AnimatePresence mode="wait">
      {!pagoActivo ? (
        <motion.section
          key="selector-metodo"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
          className="bg-white border border-[#E5DCD3] rounded-2xl p-5 space-y-3 shadow-2xs"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider">Método de Pago</h3>
            <span className="text-[11px] text-[#8C7D73]">Toque para seleccionar</span>
          </div>

          <div className="space-y-2">
            {METODOS_COBRO.map(({ id, titulo, detalle, icon: Icon, color }) => {
              const activo = metodo === id;
              return (
                <button
                  key={id}
                  onClick={() => onSelectMetodo(id)}
                  disabled={bloqueado}
                  className={`w-full p-3.5 rounded-xl flex items-center justify-between transition-all text-left ${
                    activo
                      ? 'bg-[#FFF7ED] border-2 border-[#8B4513] shadow-xs'
                      : 'bg-white border-2 border-[#E5DCD3] hover:border-[#D5C7BA]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl bg-white border border-[#E5DCD3] flex items-center justify-center ${color}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold">{titulo}</p>
                      <p className="text-[11px] text-[#8C7D73]">{detalle}</p>
                    </div>
                  </div>
                  {activo && (
                    <span className="bg-[#8B4513] text-white text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
                      <Check className="w-3 h-3" />
                      Seleccionado
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </motion.section>
      ) : (
        <motion.section
          key="impresora-ticket"
          initial={{ opacity: 0, y: 12, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.98 }}
          transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
          className="bg-white/75 border border-[#E5DCD3] rounded-2xl px-4 pt-6 pb-2 shadow-2xs flex flex-col items-center"
        >
          <ReceiptPrinter.Root stage={printerStage}>
            <ReceiptPrinter.Machine>
              <ReceiptPrinter.Header>
                <span className="font-mono text-[11px] font-medium tracking-[0.12em] text-grayscale-1/80">
                  HOLA CAFÉ·POS
                </span>
              </ReceiptPrinter.Header>

              <ReceiptPrinter.Screen>
                <div className="space-y-4">
                  <div className="flex justify-between gap-4 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium truncate">
                        Mesa {mesa} · Ticket #{ticket}
                      </p>
                      <p className="text-grayscale-8 text-xs truncate">{metodoTitulo}</p>
                    </div>
                    <strong className="font-medium shrink-0">{fmtCents(totales.total)}</strong>
                  </div>
                  <ReceiptPrinter.Status>
                    {printerStage === 'processing'
                      ? 'Generando ticket...'
                      : printerStage === 'printing'
                        ? 'Imprimiendo tu ticket...'
                        : 'Ticket generado'}
                  </ReceiptPrinter.Status>
                </div>
              </ReceiptPrinter.Screen>
            </ReceiptPrinter.Machine>

            <ReceiptPrinter.Output>
              <ReceiptPrinter.Paper id="printable-ticket" className="text-[12px] leading-relaxed">
                <img
                  src={logoImg}
                  alt="¡Hola, Café!"
                  className="w-28 h-28 mx-auto mb-3 object-contain rounded-xl"
                />
                <p className="text-center text-[11px] font-semibold tracking-[0.2em]">¡HOLA, CAFÉ!</p>
                <p className="mt-1 text-center text-[10px] leading-snug text-grayscale-11">
                  Calle Reforma #15, Barrio San Lucas, Cuilápam de Guerrero.
                </p>
                <p className="mt-0.5 text-center text-[11px] text-grayscale-11">
                  Gracias por tu visita
                </p>
                <div className="mt-2.5 text-center">
                  <span className="inline-block border border-[#1E110A] px-2.5 py-0.5 text-[11px] font-black tracking-[0.12em]">
                    MESA {String(mesa).replace(/^mesa\s*/i, '').replace(/^m(?=\d)/i, '')}
                  </span>
                </div>
                <hr className="my-4 border-dashed border-grayscale-8" />
                <dl className="space-y-1.5">
                  {items.map((it) => (
                    <div key={it.id} className="space-y-0.5">
                      <div className="flex justify-between gap-4">
                        <dt className="truncate">
                          {it.cantidad}x {it.nombre}
                          {it.descuentoProductoPct > 0 && (
                            <span className="ml-1 font-bold text-[#059669]">
                              (-{it.descuentoProductoPct}%)
                            </span>
                          )}
                        </dt>
                        <dd className="shrink-0">{fmtCents(it.cantidad * it.precioCents)}</dd>
                      </div>
                      {it.descuentoProductoPct > 0 && (
                        <div className="flex justify-between gap-4 text-[10px] text-grayscale-11 pl-3">
                          <span>Antes {fmtCents(it.cantidad * it.precioOriginalCents)}</span>
                          <span>
                            -{fmtCents(it.cantidad * (it.precioOriginalCents - it.precioCents))}
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </dl>
                <hr className="my-4 border-dashed border-grayscale-8" />
                <dl className="space-y-1.5">
                  {totales.ahorroProductos > 0 && (
                    <>
                      <div className="flex justify-between gap-4 text-grayscale-11">
                        <dt>Subtotal carta</dt>
                        <dd>{fmtCents(totales.subtotalOriginal)}</dd>
                      </div>
                      <div className="flex justify-between gap-4 text-[#059669] font-medium">
                        <dt>Desc. productos</dt>
                        <dd>-{fmtCents(totales.ahorroProductos)}</dd>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between gap-4 text-grayscale-11">
                    <dt>Subtotal</dt>
                    <dd>{fmtCents(totales.subtotal)}</dd>
                  </div>
                  {descuentoPct > 0 && (
                    <div className="flex justify-between gap-4 text-grayscale-11">
                      <dt>Descuento ({descuentoPct}%)</dt>
                      <dd>-{fmtCents(totales.descuento)}</dd>
                    </div>
                  )}
                  {totales.propina > 0 && (
                    <div className="flex justify-between gap-4 text-grayscale-11">
                      <dt>{etiquetaPropina}</dt>
                      <dd>{fmtCents(totales.propina)}</dd>
                    </div>
                  )}
                  {totales.redondeo > 0 && (
                    <div className="flex justify-between gap-4 text-[#059669] font-medium">
                      <dt>Redondeo</dt>
                      <dd>+{fmtCents(totales.redondeo)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-4 font-semibold pt-1">
                    <dt>Total pagado</dt>
                    <dd>{fmtCents(totales.total)}</dd>
                  </div>
                </dl>
                <hr className="my-4 border-dashed border-grayscale-8" />
                <dl className="space-y-1 text-[11px] text-grayscale-11">
                  <div className="flex justify-between gap-4">
                    <dt>Folio</dt>
                    <dd>#{ticket}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt>Mesa</dt>
                    <dd>Mesa {String(mesa).replace(/^mesa\s*/i, '').replace(/^m(?=\d)/i, '')}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt>Atendió</dt>
                    <dd className="truncate">{mesero}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt>Pagado con</dt>
                    <dd className="truncate">{metodoTitulo}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt>Fecha</dt>
                    <dd>{fechaPago}</dd>
                  </div>
                </dl>
                <p className="mt-6 text-center text-[10px] tracking-[0.3em] text-grayscale-8">
                  HC {ticket}
                </p>
              </ReceiptPrinter.Paper>
            </ReceiptPrinter.Output>
          </ReceiptPrinter.Root>
        </motion.section>
      )}
    </AnimatePresence>
  );
};
