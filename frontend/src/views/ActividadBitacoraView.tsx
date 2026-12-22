import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  ChefHat,
  ClipboardList,
  Download,
  History,
  Receipt,
  Search,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TicketCocina } from '../models';
import { ActivityLogCategory, ActivityLogEntry } from '../types';
import { AdminLayout } from '../components/layout/AdminLayout';
import { PaginationBar } from '../components/ui/PaginationBar';
import { KdsOrderCard } from '../components/cocina/KdsOrderCard';
import { formatMXN, toLocalDateKey } from '../utils/formatters';

type MainTab = 'bitacora' | 'cocina';
type LogFilter = 'todos' | 'alertas' | 'mesero' | 'cocina' | 'cobros';
type KitchenSubFilter = 'todos' | 'activos' | 'historial';

const FILAS_POR_PAGINA = 12;

const CATEGORY_META: Record<
  ActivityLogCategory,
  { label: string; badgeClass: string; rowAccent?: string }
> = {
  'mesero-eliminado': {
    label: 'Eliminado',
    badgeClass: 'bg-[#FEE2E2] text-[#B91C1C] border border-[#FECACA]',
    rowAccent: 'border-l-[3px] border-l-[#DC2626]',
  },
  'mesero-cancelacion': {
    label: 'Mesa cancelada',
    badgeClass: 'bg-[#FEE2E2] text-[#991B1B] border border-[#FCA5A5]',
    rowAccent: 'border-l-[3px] border-l-[#B91C1C]',
  },
  'mesero-comanda': {
    label: 'Enviado a cocina',
    badgeClass: 'bg-[#FFF7ED] text-[#B45309] border border-[#FDE68A]',
  },
  'mesero-entrega': {
    label: 'Entregado',
    badgeClass: 'bg-[#E6F7F0] text-[#047857] border border-[#A7F3D0]',
  },
  'cocina-estado': {
    label: 'Cocina',
    badgeClass: 'bg-[#E0F2FE] text-[#0369A1] border border-[#BAE6FD]',
  },
  'caja-cobro': {
    label: 'Cobro',
    badgeClass: 'bg-[#ECFDF5] text-[#065F46] border border-[#6EE7B7]',
  },
};

export const ActividadBitacoraView: React.FC = () => {
  const { bitacoraEventos, CocinaTickets } = useApp();

  const [mainTab, setMainTab] = useState<MainTab>('bitacora');
  const [todasLasFechas, setTodasLasFechas] = useState(false);
  const [fecha, setFecha] = useState(() => toLocalDateKey(new Date()));
  const [logFilter, setLogFilter] = useState<LogFilter>('todos');
  const [search, setSearch] = useState('');
  const [paginaActual, setPaginaActual] = useState(1);

  const [kitchenFilter, setKitchenFilter] = useState<KitchenSubFilter>('todos');
  const [kitchenSearch, setKitchenSearch] = useState('');

  const eventosPorFecha = useMemo(() => {
    if (todasLasFechas) return bitacoraEventos;
    return bitacoraEventos.filter((e) => e.fechaClave === fecha);
  }, [bitacoraEventos, todasLasFechas, fecha]);

  const stats = useMemo(() => {
    const eliminados = eventosPorFecha.filter((e) => e.categoria === 'mesero-eliminado');
    const cancelaciones = eventosPorFecha.filter((e) => e.categoria === 'mesero-cancelacion');
    const cocina = eventosPorFecha.filter(
      (e) => e.categoria === 'cocina-estado' || e.categoria === 'mesero-comanda',
    );
    const montoEliminado = eliminados.reduce((s, e) => s + (e.montoAfectado || 0), 0);
    const montoCancelado = cancelaciones.reduce((s, e) => s + (e.montoAfectado || 0), 0);
    return {
      eliminadosCount: eliminados.length,
      montoEliminado,
      cancelacionesCount: cancelaciones.length,
      montoCancelado,
      cocinaCount: cocina.length,
      total: eventosPorFecha.length,
    };
  }, [eventosPorFecha]);

  const eventosFiltrados = useMemo(() => {
    const q = search.trim().toLowerCase();
    return eventosPorFecha.filter((ev) => {
      if (
        logFilter === 'alertas' &&
        ev.categoria !== 'mesero-eliminado' &&
        ev.categoria !== 'mesero-cancelacion'
      ) {
        return false;
      }
      if (logFilter === 'mesero' && ev.origen !== 'Mesero') return false;
      if (logFilter === 'cocina' && ev.origen !== 'Cocina' && ev.categoria !== 'mesero-comanda') {
        return false;
      }
      if (logFilter === 'cobros' && ev.categoria !== 'caja-cobro') return false;

      if (!q) return true;
      return (
        ev.titulo.toLowerCase().includes(q) ||
        ev.detalle.toLowerCase().includes(q) ||
        ev.usuario.toLowerCase().includes(q) ||
        (ev.mesa || '').toLowerCase().includes(q) ||
        (ev.folio || '').toLowerCase().includes(q)
      );
    });
  }, [eventosPorFecha, logFilter, search]);

  const totalPaginas = Math.max(1, Math.ceil(eventosFiltrados.length / FILAS_POR_PAGINA));
  const safePage = Math.min(paginaActual, totalPaginas);
  const eventosPaginados: ActivityLogEntry[] = eventosFiltrados.slice(
    (safePage - 1) * FILAS_POR_PAGINA,
    safePage * FILAS_POR_PAGINA,
  );

  const kitchenOrdersAll = useMemo(
    () => CocinaTickets.map((t) => TicketCocina.fromJson(t).toKdsOrder()),
    [CocinaTickets],
  );
  const kitchenActivos = useMemo(
    () => kitchenOrdersAll.filter((o) => o.status !== 'delivered'),
    [kitchenOrdersAll],
  );
  const kitchenHistorial = useMemo(
    () => kitchenOrdersAll.filter((o) => o.status === 'delivered'),
    [kitchenOrdersAll],
  );

  const kitchenVisible = useMemo(() => {
    const base =
      kitchenFilter === 'activos'
        ? kitchenActivos
        : kitchenFilter === 'historial'
          ? kitchenHistorial
          : kitchenOrdersAll;
    const q = kitchenSearch.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (o) =>
        o.table.toLowerCase().includes(q) ||
        o.number.toLowerCase().includes(q) ||
        o.waiter.toLowerCase().includes(q) ||
        o.dishes.some((d) => d.name.toLowerCase().includes(q)),
    );
  }, [kitchenFilter, kitchenActivos, kitchenHistorial, kitchenOrdersAll, kitchenSearch]);

  const exportarBitacoraCsv = () => {
    const filas = [
      ['Fecha', 'Hora', 'Origen', 'Usuario', 'Categoría', 'Mesa', 'Folio', 'Acción', 'Detalle', 'Monto Afectado'],
      ...eventosFiltrados.map((e) => [
        e.fecha,
        e.hora,
        e.origen,
        e.usuario,
        CATEGORY_META[e.categoria]?.label || e.categoria,
        e.mesa || '',
        e.folio || '',
        e.titulo,
        e.detalle,
        typeof e.montoAfectado === 'number' ? e.montoAfectado.toFixed(2) : '',
      ]),
    ];
    const csv =
      '\uFEFF' +
      filas.map((f) => f.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `bitacora-${todasLasFechas ? 'completa' : fecha}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminLayout sidebarSubTitle="ACTIVIDAD Y COCINA" breadcrumbTitle="Actividad y cocina">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-black text-[#1E110A] tracking-tight">
            Actividad de Meseros y Cocina
          </h1>
          <p className="text-xs sm:text-sm text-[#786B63] mt-1 font-medium">
            Registro completo de productos eliminados, mesas canceladas, movimientos de meseros y
            pedidos de cocina.
          </p>
        </div>

        {mainTab === 'bitacora' && (
          <button
            type="button"
            onClick={exportarBitacoraCsv}
            disabled={eventosFiltrados.length === 0}
            className="self-start px-4 py-2.5 bg-white border border-[#D5C7BA] hover:bg-stone-50 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar bitácora</span>
          </button>
        )}
      </div>

      {/* Selector de pestaña principal */}
      <div className="inline-flex flex-wrap gap-1.5 p-1 bg-white border border-[#E5DCD3] rounded-2xl shadow-2xs self-start">
        <button
          type="button"
          onClick={() => setMainTab('bitacora')}
          className={`px-4 py-2 rounded-xl text-xs font-black inline-flex items-center gap-2 transition-all ${
            mainTab === 'bitacora'
              ? 'bg-[#7B3F00] text-white shadow-xs'
              : 'text-[#6E5A4E] hover:text-[#1E110A] hover:bg-[#FAF8F5]'
          }`}
        >
          <ClipboardList className="w-4 h-4" />
          <span>Bitácora de movimientos ({bitacoraEventos.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setMainTab('cocina')}
          className={`px-4 py-2 rounded-xl text-xs font-black inline-flex items-center gap-2 transition-all ${
            mainTab === 'cocina'
              ? 'bg-[#7B3F00] text-white shadow-xs'
              : 'text-[#6E5A4E] hover:text-[#1E110A] hover:bg-[#FAF8F5]'
          }`}
        >
          <ChefHat className="w-4 h-4" />
          <span>
            Pedidos e historial de cocina ({kitchenActivos.length} activos · {kitchenHistorial.length}{' '}
            hist.)
          </span>
        </button>
      </div>

      {mainTab === 'bitacora' ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-white p-4 rounded-2xl border border-[#FECACA] shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-[#B91C1C] uppercase tracking-wider">
                  PRODUCTOS ELIMINADOS
                </span>
                <Trash2 className="w-4 h-4 text-[#DC2626]" />
              </div>
              <p className="text-2xl font-black text-[#DC2626] mt-1.5">{stats.eliminadosCount}</p>
              <span className="text-[11px] text-[#786B63]">
                Monto retirado: {formatMXN(stats.montoEliminado)}
              </span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-[#FDBA74] shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-[#B45309] uppercase tracking-wider">
                  MESAS CANCELADAS
                </span>
                <AlertTriangle className="w-4 h-4 text-[#DF7B1B]" />
              </div>
              <p className="text-2xl font-black text-[#DF7B1B] mt-1.5">
                {stats.cancelacionesCount}
              </p>
              <span className="text-[11px] text-[#786B63]">
                Total cancelado: {formatMXN(stats.montoCancelado)}
              </span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-[#E5DCD3] shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-[#8C7D73] uppercase tracking-wider">
                  ACTIVIDAD COCINA
                </span>
                <UtensilsCrossed className="w-4 h-4 text-[#0369A1]" />
              </div>
              <p className="text-2xl font-black text-[#1E110A] mt-1.5">{stats.cocinaCount}</p>
              <span className="text-[11px] text-[#786B63]">Envíos, inicios y listos</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-[#E5DCD3] shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-[#8C7D73] uppercase tracking-wider">
                  TOTAL REGISTROS
                </span>
                <Receipt className="w-4 h-4 text-[#059669]" />
              </div>
              <p className="text-2xl font-black text-[#1E110A] mt-1.5">{stats.total}</p>
              <span className="text-[11px] text-[#786B63]">
                {todasLasFechas ? 'Historial acumulado' : `Fecha: ${fecha}`}
              </span>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-[#E5DCD3] shadow-2xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-2 px-3 py-2 border border-[#D5C7BA] rounded-xl bg-[#FAF8F5] text-xs font-bold">
                  <CalendarDays className="w-4 h-4 text-[#DF7B1B]" />
                  <input
                    type="date"
                    value={fecha}
                    disabled={todasLasFechas}
                    max={toLocalDateKey(new Date())}
                    onChange={(e) => {
                      if (e.target.value) {
                        setFecha(e.target.value);
                        setPaginaActual(1);
                      }
                    }}
                    className="bg-transparent outline-none text-[#1E110A] font-bold disabled:opacity-50"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setTodasLasFechas((v) => !v);
                    setPaginaActual(1);
                  }}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold transition-colors ${
                    todasLasFechas
                      ? 'bg-[#7B3F00] border-[#7B3F00] text-white'
                      : 'bg-white border-[#D5C7BA] text-[#6E5A4E] hover:bg-[#FAF8F5]'
                  }`}
                >
                  {todasLasFechas ? 'Mostrando todas las fechas' : 'Ver todas las fechas'}
                </button>
              </div>

              <div className="relative flex-1 min-w-[220px] max-w-md">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8C7D73]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPaginaActual(1);
                  }}
                  placeholder="Buscar por mesa, folio, usuario o platillo..."
                  className="w-full pl-9 pr-3 py-2 bg-white border border-[#D5C7BA] rounded-xl text-xs font-semibold text-[#1E110A] focus:outline-none focus:border-[#DF7B1B]"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'todos', label: 'Todos' },
                  { id: 'alertas', label: 'Eliminados y cancelaciones' },
                  { id: 'mesero', label: 'Solo Mesero' },
                  { id: 'cocina', label: 'Solo Cocina' },
                  { id: 'cobros', label: 'Cobros' },
                ] as { id: LogFilter; label: string }[]
              ).map((pill) => {
                const active = logFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => {
                      setLogFilter(pill.id);
                      setPaginaActual(1);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                      active
                        ? pill.id === 'alertas'
                          ? 'bg-[#DC2626] border-[#DC2626] text-white'
                          : 'bg-[#DF7B1B] border-[#DF7B1B] text-white'
                        : pill.id === 'alertas'
                          ? 'bg-[#FFF5F5] border-[#FECACA] text-[#B91C1C] hover:bg-[#FEE2E2]'
                          : 'bg-[#FAF8F5] border-[#E5DCD3] text-[#6E5A4E] hover:bg-white'
                    }`}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E5DCD3] shadow-sm overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-[#F5EFEB] flex items-center justify-between gap-2">
              <h2 className="text-base font-black text-[#1E110A]">Registro de eventos</h2>
              <span className="text-xs font-bold text-[#8C7D73] bg-[#FAF8F5] border border-[#E5DCD3] px-3 py-1 rounded-lg">
                {eventosFiltrados.length} eventos
              </span>
            </div>

            {/* Vista móvil */}
            <div className="md:hidden divide-y divide-[#F5EFEB]">
              {eventosPaginados.length === 0 ? (
                <p className="py-10 px-4 text-center text-xs font-semibold text-[#8C7D73]">
                  No hay registros para los filtros seleccionados.
                </p>
              ) : (
                eventosPaginados.map((ev) => {
                  const meta = CATEGORY_META[ev.categoria];
                  return (
                    <div key={ev.id} className={`p-4 space-y-2 ${meta.rowAccent || ''}`}>
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                        <span className="text-[11px] font-semibold text-[#8C7D73] shrink-0">
                          {ev.fecha} · {ev.hora}
                        </span>
                      </div>
                      <p className="font-bold text-xs text-[#1E110A]">
                        {ev.titulo}
                        {ev.mesa ? ` · ${ev.mesa}` : ''}
                        {ev.folio ? ` (${ev.folio})` : ''}
                      </p>
                      <p className="text-[11px] text-[#5C4E45] leading-relaxed">{ev.detalle}</p>
                      <div className="flex items-center justify-between text-[11px] text-[#8C7D73] pt-1">
                        <span>
                          {ev.origen}: <strong className="text-[#1E110A]">{ev.usuario}</strong>
                        </span>
                        {typeof ev.montoAfectado === 'number' && ev.montoAfectado > 0 && (
                          <span className="font-black text-[#1E110A]">
                            {formatMXN(ev.montoAfectado)}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Vista escritorio */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF8F5] text-[#8C7D73] font-bold border-b border-[#E5DCD3] uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3.5 px-5">FECHA / HORA</th>
                    <th className="py-3.5 px-4">TIPO</th>
                    <th className="py-3.5 px-4">USUARIO</th>
                    <th className="py-3.5 px-4">MESA / FOLIO</th>
                    <th className="py-3.5 px-4">DETALLE</th>
                    <th className="py-3.5 px-5 text-right">MONTO</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5EFEB] font-medium text-[#1E110A]">
                  {eventosPaginados.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-xs text-[#8C7D73]">
                        No hay registros para los filtros seleccionados.
                      </td>
                    </tr>
                  ) : (
                    eventosPaginados.map((ev) => {
                      const meta = CATEGORY_META[ev.categoria];
                      return (
                        <tr
                          key={ev.id}
                          className={`hover:bg-amber-50/20 transition-colors ${meta.rowAccent || ''}`}
                        >
                          <td className="py-3.5 px-5 whitespace-nowrap text-[#6E5A4E] font-semibold">
                            <div>{ev.fecha}</div>
                            <div className="text-[11px] text-[#8C7D73]">{ev.hora} h</div>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span
                              className={`inline-block px-2.5 py-1 rounded-lg text-[10px] font-black uppercase ${meta.badgeClass}`}
                            >
                              {meta.label}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="font-bold text-[#1E110A]">{ev.usuario}</div>
                            <div className="text-[10px] text-[#8C7D73] font-semibold">
                              {ev.origen}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="font-bold text-[#7B3F00]">{ev.mesa || '—'}</div>
                            {ev.folio && (
                              <div className="text-[11px] text-[#8C7D73] font-mono">{ev.folio}</div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 max-w-md">
                            <div className="font-bold text-[#1E110A]">{ev.titulo}</div>
                            <div className="text-[11px] text-[#5C4E45] mt-0.5 leading-snug">
                              {ev.detalle}
                            </div>
                          </td>
                          <td className="py-3.5 px-5 text-right whitespace-nowrap font-black">
                            {typeof ev.montoAfectado === 'number' && ev.montoAfectado > 0 ? (
                              <span
                                className={
                                  ev.categoria === 'mesero-eliminado' ||
                                  ev.categoria === 'mesero-cancelacion'
                                    ? 'text-[#DC2626]'
                                    : 'text-[#059669]'
                                }
                              >
                                {formatMXN(ev.montoAfectado)}
                              </span>
                            ) : (
                              <span className="text-[#A8988D]">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <PaginationBar
              currentPage={safePage}
              totalPages={totalPaginas}
              pageSize={FILAS_POR_PAGINA}
              summaryLeft={
                <span>
                  Mostrando{' '}
                  {eventosFiltrados.length === 0 ? 0 : (safePage - 1) * FILAS_POR_PAGINA + 1}-
                  {Math.min(eventosFiltrados.length, safePage * FILAS_POR_PAGINA)} de{' '}
                  {eventosFiltrados.length} registros
                </span>
              }
              onPageChange={setPaginaActual}
            />
          </div>
        </>
      ) : (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-[#E5DCD3] shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'todos', label: `Todos (${kitchenOrdersAll.length})` },
                  { id: 'activos', label: `En cocina ahora (${kitchenActivos.length})` },
                  { id: 'historial', label: `Historial (${kitchenHistorial.length})` },
                ] as { id: KitchenSubFilter; label: string }[]
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setKitchenFilter(t.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                    kitchenFilter === t.id
                      ? 'bg-[#7B3F00] border-[#7B3F00] text-white'
                      : 'bg-[#FAF8F5] border-[#E5DCD3] text-[#6E5A4E] hover:bg-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8C7D73]" />
              <input
                type="text"
                value={kitchenSearch}
                onChange={(e) => setKitchenSearch(e.target.value)}
                placeholder="Buscar por mesa, folio, mesero o platillo..."
                className="w-full pl-9 pr-3 py-2 bg-white border border-[#D5C7BA] rounded-xl text-xs font-semibold text-[#1E110A] focus:outline-none focus:border-[#DF7B1B]"
              />
            </div>
          </div>

          {kitchenVisible.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E5DCD3] py-12 px-4 text-center space-y-2">
              <History className="w-8 h-8 text-[#D5C7BA] mx-auto" />
              <p className="text-xs font-bold text-[#6E5A4E]">
                No hay pedidos de cocina en esta vista.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {kitchenVisible.map((order) => (
                <KdsOrderCard key={order.id} order={order} readOnly />
              ))}
            </div>
          )}
        </div>
      )}
    </AdminLayout>
  );
};
