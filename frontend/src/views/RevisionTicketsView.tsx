import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Download,
  ReceiptText,
  Search,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { FONDO_CAJA_BASE, MAX_EFECTIVO_CONTADO, STORAGE_KEYS } from '../constants';
import { getMontoParaCorte, TicketRegistrado } from '../models';
import { impresionService, storageService, ticketPrintService } from '../services';
import { AdminLayout } from '../components/layout/AdminLayout';
import {
  TicketDetallePanel,
  type MetodoPagoTicket,
  type TicketDiaItem,
} from '../components/tickets/TicketDetallePanel';
import { ArqueoCajaPanel } from '../components/tickets/ArqueoCajaPanel';
import { formatMXN, toLocalDateKey } from '../utils/formatters';
import { showToast } from '../utils/alerts';

type ModoVista = 'todos-tickets' | 'por-corte';
type FiltroTickets =
  | 'todos'
  | 'pendientes'
  | 'revisados'
  | 'sin-corte'
  | 'con-corte'
  | MetodoPagoTicket
  | 'cancelados';

interface RevisionDia {
  revisados: string[];
  efectivoContado: string;
  finalizado: boolean;
}

const desdeClaveFecha = (clave: string) => {
  const [y, m, d] = clave.split('-').map(Number);
  return new Date(y, m - 1, d);
};

const formatFechaDesdeClave = (clave?: string) => {
  if (!clave) return '';
  const d = desdeClaveFecha(clave);
  if (Number.isNaN(d.getTime())) return clave;
  return d.toLocaleDateString('es-MX', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

const mapTicketItem = (t: TicketRegistrado): TicketDiaItem => {
  const subtotal = Number(t.subtotal || 0);
  const descuento = Number(t.descuento || 0);
  const propina = Number(t.propina || 0);
  const montoCorte = getMontoParaCorte(t);
  const redondeoCalculado = Number(
    Math.max(0, montoCorte - Math.max(0, subtotal - descuento)).toFixed(2),
  );
  const redondeo =
    typeof t.redondeo === 'number' ? Number(t.redondeo.toFixed(2)) : redondeoCalculado;
  return {
    id: t.id,
    folio: t.folio,
    hora: t.hora,
    fechaCorta: formatFechaDesdeClave(t.fechaClave),
    corteId: t.corteId,
    pago: t.pago,
    estado: t.estado,
    mesa: t.mesa,
    mesero: t.mesero,
    personas: t.personas,
    lineas: t.lineas,
    subtotal,
    descuento,
    propina,
    redondeo,
    total: t.total,
    montoCorte,
  };
};

export const RevisionTicketsView: React.FC = () => {
  const { agregarAdminNotificacion, ticketsRegistrados, cortesCaja } = useApp();

  const [modoVista, setModoVista] = useState<ModoVista>('todos-tickets');
  const [fecha, setFecha] = useState(() => toLocalDateKey(new Date()));
  const [todasLasFechas, setTodasLasFechas] = useState(false);
  const [corteSeleccionadoId, setCorteSeleccionadoId] = useState<string>('todos');
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState<FiltroTickets>('todos');
  const [seleccionadoId, setSeleccionadoId] = useState<string | null>(null);
  const [revisiones, setRevisiones] = useState<Record<string, RevisionDia>>(() =>
    storageService.getJson<Record<string, RevisionDia>>(STORAGE_KEYS.REVISION_TICKETS_CHECKED, {}),
  );

  useEffect(() => {
    storageService.setJson(STORAGE_KEYS.REVISION_TICKETS_CHECKED, revisiones);
  }, [revisiones]);

  const cortesDelDia = useMemo(
    () => cortesCaja.filter((c) => c.fechaClave === fecha),
    [cortesCaja, fecha],
  );

  const ticketsTodosModo: TicketDiaItem[] = useMemo(() => {
    return ticketsRegistrados
      .filter((t) => (todasLasFechas ? true : t.fechaClave === fecha))
      .map(mapTicketItem);
  }, [ticketsRegistrados, fecha, todasLasFechas]);

  const ticketsPorCorteModo: TicketDiaItem[] = useMemo(() => {
    return ticketsRegistrados
      .filter(
        (t) =>
          t.fechaClave === fecha &&
          Boolean(t.corteId) &&
          (corteSeleccionadoId === 'todos' || t.corteId === corteSeleccionadoId),
      )
      .map(mapTicketItem);
  }, [ticketsRegistrados, fecha, corteSeleccionadoId]);

  const tickets = modoVista === 'todos-tickets' ? ticketsTodosModo : ticketsPorCorteModo;

  const revisionDia: RevisionDia = revisiones[fecha] ?? {
    revisados: [],
    efectivoContado: '',
    finalizado: false,
  };
  const revisados = useMemo(() => new Set(revisionDia.revisados), [revisionDia.revisados]);

  useEffect(() => {
    setCorteSeleccionadoId('todos');
    setBusqueda('');
    setFiltro('todos');
  }, [fecha, modoVista]);

  useEffect(() => {
    if (!tickets.some((t) => t.id === seleccionadoId)) {
      setSeleccionadoId(tickets[0]?.id ?? null);
    }
  }, [tickets, seleccionadoId]);

  const actualizarRevision = (cambios: Partial<RevisionDia>) => {
    setRevisiones((prev) => ({
      ...prev,
      [fecha]: {
        ...(prev[fecha] ?? { revisados: [], efectivoContado: '', finalizado: false }),
        ...cambios,
      },
    }));
  };

  const alternarRevisado = (id: string) => {
    if (revisionDia.finalizado) return;
    const nuevo = new Set(revisados);
    if (nuevo.has(id)) nuevo.delete(id);
    else nuevo.add(id);
    actualizarRevision({ revisados: Array.from(nuevo) });
  };

  const pagados = tickets.filter((t) => t.estado === 'Pagado');
  const ventaNeta = Number(pagados.reduce((s, t) => s + t.montoCorte, 0).toFixed(2));
  const porMetodo = (m: MetodoPagoTicket) =>
    Number(
      pagados
        .filter((t) => t.pago === m)
        .reduce((s, t) => s + t.montoCorte, 0)
        .toFixed(2),
    );
  const totalEfectivo = porMetodo('Efectivo');
  const totalTarjeta = porMetodo('Tarjeta');
  const totalTransferencia = porMetodo('Transferencia');
  const cuentaEfectivo = pagados.filter((t) => t.pago === 'Efectivo').length;
  const numRevisados = tickets.filter((t) => revisados.has(t.id)).length;
  const pendientes = tickets.length - numRevisados;
  const sinCorteCount = ticketsTodosModo.filter((t) => !t.corteId).length;

  const hayCorteRegistrado = cortesDelDia.length > 0 && ticketsPorCorteModo.length > 0;
  const efectivoEsperado = hayCorteRegistrado ? FONDO_CAJA_BASE + totalEfectivo : 0;
  const contadoNum = parseFloat(revisionDia.efectivoContado.replace(/[^0-9.]/g, ''));
  const hayContado = hayCorteRegistrado && !Number.isNaN(contadoNum);
  const diferencia = hayContado ? contadoNum - efectivoEsperado : 0;

  const handleEfectivoContadoChange = (raw: string) => {
    const limpio = raw.replace(/[^0-9.]/g, '');
    const partes = limpio.split('.');
    const normalizado =
      partes.length > 1 ? `${partes[0]}.${partes.slice(1).join('').slice(0, 2)}` : partes[0];
    if (normalizado === '' || normalizado === '.') {
      actualizarRevision({ efectivoContado: normalizado });
      return;
    }
    const valorNum = parseFloat(normalizado);
    if (!Number.isNaN(valorNum) && valorNum > MAX_EFECTIVO_CONTADO) {
      actualizarRevision({ efectivoContado: String(MAX_EFECTIVO_CONTADO) });
      return;
    }
    actualizarRevision({ efectivoContado: normalizado });
  };

  const ticketsFiltrados = tickets.filter((t) => {
    const q = busqueda.trim().toLowerCase();
    if (
      q &&
      !t.folio.toLowerCase().includes(q) &&
      !t.mesero.toLowerCase().includes(q) &&
      !t.mesa.toLowerCase().includes(q)
    ) {
      return false;
    }
    switch (filtro) {
      case 'pendientes':
        return !revisados.has(t.id);
      case 'revisados':
        return revisados.has(t.id);
      case 'sin-corte':
        return !t.corteId;
      case 'con-corte':
        return Boolean(t.corteId);
      case 'cancelados':
        return t.estado === 'Cancelado';
      case 'Efectivo':
      case 'Tarjeta':
      case 'Transferencia':
        return t.pago === filtro;
      default:
        return true;
    }
  });

  const seleccionado = tickets.find((t) => t.id === seleccionadoId) ?? null;

  const fechaObj = desdeClaveFecha(fecha);
  const esHoy = fecha === toLocalDateKey(new Date());
  const diaSemana = fechaObj.toLocaleDateString('es-MX', { weekday: 'long' });
  const diaSemanaCap = diaSemana.charAt(0).toUpperCase() + diaSemana.slice(1);
  const fechaCorta = fechaObj.toLocaleDateString('es-MX', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const numCorte = `#${String(fechaObj.getDate()).padStart(2, '0')}`;

  const moverDia = (delta: number) => {
    const d = desdeClaveFecha(fecha);
    d.setDate(d.getDate() + delta);
    const nueva = toLocalDateKey(d);
    if (nueva > toLocalDateKey(new Date())) return;
    setFecha(nueva);
  };

  const exportarCsv = () => {
    const filas = [
      [
        'Folio',
        'Fecha',
        'Hora',
        'Mesa',
        'Mesero',
        'Corte',
        'Pago',
        'Estado',
        'Subtotal',
        'Descuento',
        'Redondeo',
        'Propina (no corte)',
        'Total Corte',
        'Revisado',
      ],
      ...tickets.map((t) => [
        t.folio,
        t.fechaCorta || fechaCorta,
        t.hora,
        t.mesa,
        t.mesero,
        t.corteId || 'Sin corte',
        t.pago,
        t.estado,
        t.subtotal.toFixed(2),
        t.descuento.toFixed(2),
        t.redondeo.toFixed(2),
        t.propina.toFixed(2),
        t.montoCorte.toFixed(2),
        revisados.has(t.id) ? 'Sí' : 'No',
      ]),
      [],
      ['Efectivo (sin propina)', '', '', '', '', '', '', '', '', '', '', '', totalEfectivo.toFixed(2)],
      ['Tarjeta (sin propina)', '', '', '', '', '', '', '', '', '', '', '', totalTarjeta.toFixed(2)],
      [
        'Transferencia (sin propina)',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        totalTransferencia.toFixed(2),
      ],
      ['Venta neta', '', '', '', '', '', '', '', '', '', '', '', ventaNeta.toFixed(2)],
    ];
    const csv =
      '\uFEFF' +
      filas.map((f) => f.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download =
      modoVista === 'todos-tickets'
        ? `tickets-${todasLasFechas ? 'todos' : fecha}.csv`
        : `corte-${fecha}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const finalizarRevision = () => {
    actualizarRevision({ finalizado: true });
    agregarAdminNotificacion({
      tipo: 'corte',
      titulo: `Corte ${numCorte} verificado`,
      mensaje: `${ticketsPorCorteModo.length} tickets revisados · Venta neta ${formatMXN(ventaNeta)}${
        diferencia !== 0
          ? ` · Diferencia ${diferencia > 0 ? '+' : ''}${formatMXN(diferencia)}`
          : ''
      }`,
      vistaDestino: 'revision-tickets',
    });
    showToast({
      icon: 'success',
      title: `Corte ${numCorte} verificado`,
      timer: 2500,
    });
  };

  const puedeFinalizar =
    ticketsPorCorteModo.length > 0 && pendientes === 0 && hayContado && !revisionDia.finalizado;

  const mensajeFinal = revisionDia.finalizado
    ? 'La revisión de este corte ya fue finalizada.'
    : ticketsPorCorteModo.length === 0
      ? 'No hay tickets incluidos en cortes para este día.'
      : pendientes > 0
        ? `Revisa los ${pendientes} ticket${pendientes === 1 ? '' : 's'} pendiente${pendientes === 1 ? '' : 's'} y aclara el faltante antes de finalizar.`
        : !hayContado
          ? 'Captura el efectivo contado en caja para finalizar.'
          : 'Todo listo. Puedes finalizar la revisión del corte.';

  const badgeEstado = (t: TicketDiaItem) =>
    t.estado === 'Pagado' ? 'bg-[#E3F4EA] text-[#16794A]' : 'bg-[#FDE8E8] text-[#C62828]';

  return (
    <AdminLayout sidebarSubTitle="REVISIÓN DE TICKETS" breadcrumbTitle="Revisión de tickets">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-black text-[#1E110A] tracking-tight">
            {modoVista === 'todos-tickets' ? 'Todos los tickets' : 'Corte de caja detallado'}
          </h1>
          <p className="text-xs sm:text-sm text-[#786B63] mt-1 font-medium">
            {modoVista === 'todos-tickets'
              ? 'Consulta en tiempo real todos los tickets generados, con o sin corte de caja.'
              : 'Revisa las ventas del corte y corrobora cada ticket antes de cerrar.'}
          </p>
        </div>
        <button
          type="button"
          onClick={exportarCsv}
          disabled={tickets.length === 0}
          className="self-start px-4 py-2.5 bg-white border border-[#D5C7BA] hover:bg-stone-50 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors disabled:opacity-50"
        >
          <Download className="w-3.5 h-3.5" />
          {modoVista === 'todos-tickets' ? 'Exportar tickets' : 'Exportar corte'}
        </button>
      </div>

      {/* Selector de modo: Todos los tickets (sin corte) vs Revisión por corte */}
      <div className="inline-flex flex-wrap gap-1.5 p-1 bg-white border border-[#E5DCD3] rounded-2xl shadow-2xs self-start">
        <button
          type="button"
          onClick={() => setModoVista('todos-tickets')}
          className={`px-4 py-2 rounded-xl text-xs font-black inline-flex items-center gap-2 transition-all ${
            modoVista === 'todos-tickets'
              ? 'bg-[#7B3F00] text-white shadow-xs'
              : 'text-[#6E5A4E] hover:text-[#1E110A] hover:bg-[#FAF8F5]'
          }`}
        >
          <ReceiptText className="w-4 h-4" />
          <span>Todos los tickets ({ticketsTodosModo.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setModoVista('por-corte')}
          className={`px-4 py-2 rounded-xl text-xs font-black inline-flex items-center gap-2 transition-all ${
            modoVista === 'por-corte'
              ? 'bg-[#7B3F00] text-white shadow-xs'
              : 'text-[#6E5A4E] hover:text-[#1E110A] hover:bg-[#FAF8F5]'
          }`}
        >
          <ClipboardCheck className="w-4 h-4" />
          <span>Revisión por corte de caja ({ticketsPorCorteModo.length})</span>
        </button>
      </div>

      <section className="bg-white border border-[#E5DCD3] rounded-2xl px-5 py-4 shadow-2xs flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-6">
          <div>
            <label className="block text-[11px] font-semibold text-[#8C7D73] mb-1.5">
              Día a consultar
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <label className="relative flex items-center gap-2 px-3 py-2 border border-[#D5C7BA] rounded-xl bg-[#FAF8F5] text-xs font-bold cursor-pointer focus-within:border-[#DF7B1B]">
                <CalendarDays className="w-4 h-4 text-[#DF7B1B]" />
                <input
                  type="date"
                  value={fecha}
                  disabled={modoVista === 'todos-tickets' && todasLasFechas}
                  max={toLocalDateKey(new Date())}
                  onChange={(e) => e.target.value && setFecha(e.target.value)}
                  className="bg-transparent outline-none text-[#1E110A] font-bold cursor-pointer disabled:opacity-50"
                />
              </label>
              <button
                type="button"
                disabled={modoVista === 'todos-tickets' && todasLasFechas}
                onClick={() => moverDia(-1)}
                className="w-8 h-8 rounded-lg border border-[#E5DCD3] bg-white hover:bg-stone-50 flex items-center justify-center disabled:opacity-40"
                title="Día anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => moverDia(1)}
                disabled={esHoy || (modoVista === 'todos-tickets' && todasLasFechas)}
                className="w-8 h-8 rounded-lg border border-[#E5DCD3] bg-white hover:bg-stone-50 flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed"
                title="Día siguiente"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              {modoVista === 'todos-tickets' && (
                <button
                  type="button"
                  onClick={() => setTodasLasFechas((v) => !v)}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold transition-colors ${
                    todasLasFechas
                      ? 'bg-[#DF7B1B] border-[#DF7B1B] text-white'
                      : 'bg-white border-[#D5C7BA] text-[#6E5A4E] hover:bg-[#FAF8F5]'
                  }`}
                >
                  {todasLasFechas ? 'Mostrando todas las fechas' : 'Ver todas las fechas'}
                </button>
              )}
            </div>
          </div>

          {modoVista === 'por-corte' ? (
            <>
              <div className="pb-0.5">
                {cortesDelDia.length > 0 ? (
                  <>
                    <p className="text-sm font-black">
                      {diaSemanaCap} · Corte realizado a las{' '}
                      {(corteSeleccionadoId === 'todos'
                        ? cortesDelDia[0]?.horaCorte
                        : cortesDelDia.find((c) => c.id === corteSeleccionadoId)?.horaCorte) ||
                        cortesDelDia[0]?.fecha}{' '}
                      h
                    </p>
                    <p className="text-[11px] text-[#8C7D73]">
                      {corteSeleccionadoId === 'todos'
                        ? `${cortesDelDia.length === 1 ? `Corte ${cortesDelDia[0].id}` : `${cortesDelDia.length} cortes en el día`} · Encargado: ${cortesDelDia[0].mesero}`
                        : (() => {
                            const c = cortesDelDia.find((x) => x.id === corteSeleccionadoId);
                            return c ? `Corte ${c.id} · Encargado: ${c.mesero}` : `Corte ${numCorte}`;
                          })()}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-sm font-black">{diaSemanaCap}</p>
                    <p className="text-[11px] text-[#8C7D73]">
                      Sin cortes realizados aún en esta fecha · Usa &ldquo;Todos los tickets&rdquo;
                      para verlos antes del corte
                    </p>
                  </>
                )}
              </div>

              {cortesDelDia.length > 1 && (
                <div>
                  <label className="block text-[11px] font-semibold text-[#8C7D73] mb-1.5">
                    Corte del día
                  </label>
                  <select
                    value={corteSeleccionadoId}
                    onChange={(e) => setCorteSeleccionadoId(e.target.value)}
                    className="px-3 py-2 border border-[#D5C7BA] rounded-xl bg-[#FAF8F5] text-xs font-bold text-[#1E110A] outline-none"
                  >
                    <option value="todos">Todos los cortes ({cortesDelDia.length})</option>
                    {cortesDelDia.map((c) => (
                      <option key={c.id} value={c.id}>
                        Corte {c.id} · {c.horaCorte || c.fecha} ({c.mesero})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </>
          ) : (
            <div className="pb-0.5">
              <p className="text-sm font-black">
                {todasLasFechas ? 'Historial completo de tickets' : `${diaSemanaCap} · ${fechaCorta}`}
              </p>
              <p className="text-[11px] text-[#8C7D73]">
                {sinCorteCount > 0
                  ? `${sinCorteCount} ticket(s) pendientes de corte · ${ticketsTodosModo.length - sinCorteCount} ya en corte`
                  : 'Todos los tickets mostrados ya tienen corte asignado'}
              </p>
            </div>
          )}
        </div>

        {modoVista === 'por-corte' && (
          <span
            className={`text-[11px] font-bold px-3 py-1.5 rounded-lg border ${
              revisionDia.finalizado
                ? 'bg-[#E3F4EA] border-[#B7E1C8] text-[#16794A]'
                : 'bg-[#FFF4E5] border-[#F6D3A6] text-[#B45309]'
            }`}
          >
            {revisionDia.finalizado ? 'Corte verificado' : 'Corte por verificar'}
          </span>
        )}
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white border border-[#E5DCD3] rounded-2xl px-5 py-4 shadow-2xs">
          <span className="block text-[11px] font-semibold text-[#8C7D73]">
            {modoVista === 'todos-tickets' ? 'Venta neta acumulada' : 'Venta neta del corte'}
          </span>
          <span className="block text-2xl font-black leading-tight mt-1">
            {formatMXN(ventaNeta)}
          </span>
          <span className="text-[11px] text-[#8C7D73]">{pagados.length} tickets pagados</span>
        </div>
        <div className="bg-white border border-[#E5DCD3] rounded-2xl px-5 py-4 shadow-2xs">
          <span className="block text-[11px] font-semibold text-[#8C7D73]">
            Tickets generados
          </span>
          <span className="block text-3xl font-black leading-tight mt-1">{tickets.length}</span>
          <span className="text-[11px] text-[#8C7D73]">
            {tickets.length - pagados.length > 0
              ? `${tickets.length - pagados.length} cancelado(s)`
              : 'Sin cancelaciones'}
          </span>
        </div>
        {modoVista === 'todos-tickets' ? (
          <div className="bg-white border border-[#E5DCD3] rounded-2xl px-5 py-4 shadow-2xs">
            <span className="block text-[11px] font-semibold text-[#8C7D73]">
              Pendientes de corte
            </span>
            <span className="block text-2xl font-black leading-tight mt-1 text-[#DF7B1B]">
              {sinCorteCount}
            </span>
            <span className="text-[11px] text-[#8C7D73]">
              {ticketsTodosModo.length - sinCorteCount} ya incluidos en corte
            </span>
          </div>
        ) : (
          <div className="bg-white border border-[#E5DCD3] rounded-2xl px-5 py-4 shadow-2xs">
            <span className="block text-[11px] font-semibold text-[#8C7D73]">
              Tickets revisados
            </span>
            <span className="block text-2xl font-black leading-tight mt-1">
              {numRevisados} de {tickets.length}
            </span>
            <span className={`text-[11px] ${pendientes > 0 ? 'text-[#B45309]' : 'text-[#16794A]'}`}>
              {pendientes > 0 ? `${pendientes} pendientes de revisión` : 'Todos revisados'}
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.55fr_1fr] gap-5 items-start">
        <section className="bg-white border border-[#E5DCD3] rounded-2xl shadow-2xs overflow-hidden">
          <div className="px-5 pt-5 pb-3 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-black">
                {modoVista === 'todos-tickets' ? 'Listado general de tickets' : 'Tickets del corte'}
              </h2>
              <p className="text-[11px] text-[#8C7D73]">
                {modoVista === 'todos-tickets' && todasLasFechas
                  ? 'Todos los tickets registrados (con y sin corte)'
                  : `Tickets del ${fechaCorta}`}
              </p>
            </div>
            <span className="text-[11px] font-bold text-[#8C7D73] bg-[#FAF8F5] border border-[#E5DCD3] px-2.5 py-1 rounded-lg">
              {tickets.length} tickets
            </span>
          </div>

          <div className="px-5 pb-3 flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 flex-1 min-w-[180px] border border-[#D5C7BA] rounded-xl px-3 py-2 bg-[#FAF8F5] focus-within:border-[#DF7B1B] focus-within:bg-white">
              <Search className="w-3.5 h-3.5 text-[#8C7D73]" />
              <input
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar por folio, mesa o mesero"
                className="w-full bg-transparent outline-none text-xs placeholder:text-[#A8988D]"
              />
            </div>
            <select
              value={filtro}
              onChange={(e) => setFiltro(e.target.value as FiltroTickets)}
              className="border border-[#D5C7BA] rounded-xl px-3 py-2 bg-white text-xs font-semibold outline-none focus:border-[#DF7B1B] cursor-pointer"
            >
              <option value="todos">Todos los tickets</option>
              {modoVista === 'todos-tickets' ? (
                <>
                  <option value="sin-corte">Sin corte aún</option>
                  <option value="con-corte">Ya con corte</option>
                </>
              ) : (
                <>
                  <option value="pendientes">Pendientes</option>
                  <option value="revisados">Revisados</option>
                </>
              )}
              <option value="Efectivo">Efectivo</option>
              <option value="Tarjeta">Tarjeta</option>
              <option value="Transferencia">Transferencia</option>
              <option value="cancelados">Cancelados</option>
            </select>
            {modoVista === 'por-corte' && (
              <span className="text-[11px] text-[#8C7D73] font-semibold px-1">
                {numRevisados} revisados
              </span>
            )}
          </div>

          {/* Vista móvil en tarjetas */}
          <div className="md:hidden divide-y divide-[#F5EFEB] border-t border-[#E5DCD3]">
            {ticketsFiltrados.map((t) => {
              const activo = t.id === seleccionadoId;
              const revisado = revisados.has(t.id);
              return (
                <div
                  key={t.id}
                  onClick={() => setSeleccionadoId(t.id)}
                  className={`p-4 flex items-center gap-3 cursor-pointer transition-colors ${
                    activo ? 'bg-[#FFF4E5] border-l-[3px] border-[#DF7B1B]' : 'hover:bg-amber-50/30'
                  }`}
                >
                  {modoVista === 'por-corte' && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        alternarRevisado(t.id);
                      }}
                      disabled={revisionDia.finalizado}
                      aria-label={revisado ? 'Marcar como pendiente' : 'Marcar como revisado'}
                      className={`w-5 h-5 rounded flex items-center justify-center border shrink-0 transition-colors disabled:cursor-not-allowed ${
                        revisado
                          ? 'bg-[#7B3F00] border-[#7B3F00] text-white'
                          : 'bg-white border-[#BFAF9F]'
                      }`}
                    >
                      {revisado && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                    </button>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs text-[#1E110A] truncate">
                        {t.folio} · <span className="text-[#7B3F00]">{t.mesa}</span>
                      </span>
                      <span
                        className={`font-black text-xs shrink-0 ${
                          t.estado === 'Cancelado' ? 'line-through text-[#A8988D]' : 'text-[#1E110A]'
                        }`}
                      >
                        {formatMXN(t.montoCorte)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mt-1">
                      <span className="text-[11px] text-[#786B63] truncate">
                        {todasLasFechas && t.fechaCorta ? `${t.fechaCorta} · ` : ''}
                        {t.hora} · {t.pago}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {modoVista === 'todos-tickets' && (
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              t.corteId
                                ? 'bg-[#FAF8F5] text-[#6E5A4E] border border-[#E5DCD3]'
                                : 'bg-[#FFF4E5] text-[#B45309] border border-[#F6D3A6]'
                            }`}
                          >
                            {t.corteId ? `Corte ${t.corteId}` : 'Sin corte'}
                          </span>
                        )}
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${badgeEstado(
                            t,
                          )}`}
                        >
                          {t.estado}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
            {ticketsFiltrados.length === 0 && (
              <p className="py-10 px-4 text-center text-xs text-[#8C7D73]">
                {tickets.length === 0
                  ? 'Sin tickets registrados para esta vista.'
                  : 'Ningún ticket coincide con los filtros actuales.'}
              </p>
            )}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF8F5] text-[#8C7D73] font-bold border-y border-[#E5DCD3] uppercase tracking-wider text-[10px]">
                <tr>
                  {modoVista === 'por-corte' && <th className="py-3 pl-5 pr-2">Rev.</th>}
                  <th className={`py-3 ${modoVista === 'por-corte' ? 'px-2' : 'pl-5 pr-2'}`}>
                    Ticket
                  </th>
                  <th className="py-3 px-2">Mesa</th>
                  <th className="py-3 px-2">{todasLasFechas ? 'Fecha / Hora' : 'Hora'}</th>
                  <th className="py-3 px-2">Pago</th>
                  {modoVista === 'todos-tickets' && <th className="py-3 px-2">Corte</th>}
                  <th className="py-3 px-2 text-right">Total</th>
                  <th className="py-3 px-3">Estado</th>
                  <th className="py-3 pr-4" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5EFEB] font-medium">
                {ticketsFiltrados.map((t) => {
                  const activo = t.id === seleccionadoId;
                  const revisado = revisados.has(t.id);
                  return (
                    <tr
                      key={t.id}
                      onClick={() => setSeleccionadoId(t.id)}
                      className={`cursor-pointer transition-colors ${
                        activo ? 'bg-[#FFF4E5]' : 'hover:bg-amber-50/30'
                      }`}
                    >
                      {modoVista === 'por-corte' && (
                        <td
                          className={`py-3 pl-5 pr-2 ${
                            activo ? 'border-l-[3px] border-[#DF7B1B] pl-[17px]' : ''
                          }`}
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              alternarRevisado(t.id);
                            }}
                            disabled={revisionDia.finalizado}
                            aria-label={
                              revisado ? 'Marcar como pendiente' : 'Marcar como revisado'
                            }
                            className={`w-4 h-4 rounded flex items-center justify-center border transition-colors disabled:cursor-not-allowed ${
                              revisado
                                ? 'bg-[#7B3F00] border-[#7B3F00] text-white'
                                : 'bg-white border-[#BFAF9F] hover:border-[#7B3F00]'
                            }`}
                          >
                            {revisado && <Check className="w-3 h-3" strokeWidth={3} />}
                          </button>
                        </td>
                      )}
                      <td
                        className={`py-3 font-bold ${
                          modoVista === 'por-corte'
                            ? 'px-2'
                            : activo
                              ? 'border-l-[3px] border-[#DF7B1B] pl-[17px] pr-2'
                              : 'pl-5 pr-2'
                        }`}
                      >
                        {t.folio}
                      </td>
                      <td className="py-3 px-2 font-bold text-[#7B3F00]">{t.mesa}</td>
                      <td className="py-3 px-2 text-[#786B63]">
                        {todasLasFechas && t.fechaCorta ? `${t.fechaCorta} · ${t.hora}` : t.hora}
                      </td>
                      <td className="py-3 px-2 text-[#786B63]">{t.pago}</td>
                      {modoVista === 'todos-tickets' && (
                        <td className="py-3 px-2">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              t.corteId
                                ? 'bg-[#FAF8F5] text-[#6E5A4E] border border-[#E5DCD3]'
                                : 'bg-[#FFF4E5] text-[#B45309] border border-[#F6D3A6]'
                            }`}
                          >
                            {t.corteId ? `Corte ${t.corteId}` : 'Sin corte'}
                          </span>
                        </td>
                      )}
                      <td
                        className={`py-3 px-2 text-right font-black ${
                          t.estado === 'Cancelado' ? 'line-through text-[#A8988D]' : ''
                        }`}
                      >
                        {formatMXN(t.montoCorte)}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${badgeEstado(
                            t,
                          )}`}
                        >
                          {t.estado}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-right">
                        <ChevronRight
                          className={`w-4 h-4 inline ${
                            activo ? 'text-[#DF7B1B]' : 'text-[#A8988D]'
                          }`}
                        />
                      </td>
                    </tr>
                  );
                })}
                {ticketsFiltrados.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-[#8C7D73]">
                      {tickets.length === 0
                        ? 'No se generaron tickets para esta selección.'
                        : 'Ningún ticket coincide con el filtro.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="px-5 py-4 border-t border-[#E5DCD3] bg-[#FAF8F5] flex items-center justify-between">
            <span className="text-[11px] text-[#8C7D73]">
              {ticketsFiltrados.length} de {tickets.length} tickets · Total pagado
            </span>
            <span className="text-lg font-black">{formatMXN(ventaNeta)}</span>
          </div>
        </section>

        <section className="bg-white border border-[#E5DCD3] rounded-2xl shadow-2xs p-5 lg:sticky lg:top-6">
          {seleccionado ? (
            <TicketDetallePanel
              ticket={seleccionado}
              fechaCorta={seleccionado.fechaCorta || fechaCorta}
              revisado={revisados.has(seleccionado.id)}
              bloqueado={revisionDia.finalizado}
              showReviewButton={modoVista === 'por-corte'}
              onAlternar={() => alternarRevisado(seleccionado.id)}
              onImprimir={async () => {
                const payload = {
                  ...seleccionado,
                  fechaCorta: seleccionado.fechaCorta || fechaCorta,
                };
                if (impresionService.isPrintStationEnabled()) {
                  ticketPrintService.printRevisionTicket(payload);
                  return;
                }
                try {
                  await impresionService.encolarRevision(payload, seleccionado.mesero);
                  showToast({
                    icon: 'success',
                    title: `Ticket ${seleccionado.folio} enviado a impresora de caja`,
                    timer: 2500,
                    background: '#ECFDF5',
                  });
                } catch {
                  ticketPrintService.printRevisionTicket(payload);
                }
              }}
              badgeClase={badgeEstado(seleccionado)}
            />
          ) : (
            <div className="py-16 text-center text-[#8C7D73] text-xs flex flex-col items-center gap-2">
              <ReceiptText className="w-8 h-8 text-[#D5C7BA]" />
              Selecciona un ticket para ver su detalle.
            </div>
          )}
        </section>
      </div>

      {modoVista === 'por-corte' && (
        <ArqueoCajaPanel
          totalEfectivo={totalEfectivo}
          totalTarjeta={totalTarjeta}
          totalTransferencia={totalTransferencia}
          cuentaEfectivo={cuentaEfectivo}
          hayCorteRegistrado={hayCorteRegistrado}
          efectivoEsperado={efectivoEsperado}
          efectivoContado={revisionDia.efectivoContado}
          hayContado={hayContado}
          diferencia={diferencia}
          finalizado={revisionDia.finalizado}
          puedeFinalizar={puedeFinalizar}
          mensajeFinal={mensajeFinal}
          onChangeEfectivoContado={handleEfectivoContadoChange}
          onFinalizarRevision={finalizarRevision}
        />
      )}
    </AdminLayout>
  );
};
