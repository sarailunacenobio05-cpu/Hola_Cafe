import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  Banknote,
  BarChart3,
  Calendar,
  Coffee,
  CreditCard,
  DollarSign,
  QrCode,
  ReceiptText,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AdminLayout } from '../components/layout/AdminLayout';
import {
  estadisticaService,
  type EstadisticasResponseDTO,
  type PeriodoEstadistica,
} from '../services';
import { TicketRegistrado } from '../models';
import { MenuItem } from '../types';
import { formatDecimal, toLocalDateKey } from '../utils/formatters';

const PERIODOS: { id: PeriodoEstadistica; label: string }[] = [
  { id: 'dia', label: 'Día' },
  { id: 'semana', label: 'Semana' },
  { id: 'mes', label: 'Mes' },
  { id: 'anio', label: 'Año' },
];

const DIAS_SEMANA_CORTOS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const MESES_CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function getDateRange(periodo: PeriodoEstadistica, fechaStr: string): { inicio: string; fin: string } {
  const d = parseLocalDate(fechaStr);
  if (periodo === 'semana') {
    const day = d.getDay();
    const diffToMon = day === 0 ? -6 : 1 - day;
    const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() + diffToMon);
    const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
    return { inicio: toLocalDateKey(monday), fin: toLocalDateKey(sunday) };
  }
  if (periodo === 'mes') {
    const first = new Date(d.getFullYear(), d.getMonth(), 1);
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    return { inicio: toLocalDateKey(first), fin: toLocalDateKey(last) };
  }
  if (periodo === 'anio') {
    return { inicio: `${d.getFullYear()}-01-01`, fin: `${d.getFullYear()}-12-31` };
  }
  return { inicio: fechaStr, fin: fechaStr };
}

function formatRangeLabel(periodo: PeriodoEstadistica, inicio: string, fin: string): string {
  const dIni = parseLocalDate(inicio);
  const dFin = parseLocalDate(fin);
  if (periodo === 'dia') {
    return dIni.toLocaleDateString('es-MX', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }
  if (periodo === 'semana') {
    const a = dIni.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
    const b = dFin.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
    return `Semana del ${a} al ${b}`;
  }
  if (periodo === 'mes') {
    return dIni.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' });
  }
  return `Año ${dIni.getFullYear()}`;
}

function resolveBucketForTicket(periodo: PeriodoEstadistica, fechaClave: string, hora: string): string {
  if (periodo === 'dia') {
    const h = parseInt((hora || '12:00').split(':')[0], 10);
    const validH = Number.isFinite(h) ? h : 12;
    const bucketHour = Math.max(8, Math.min(22, Math.floor(validH / 2) * 2));
    return `${String(bucketHour).padStart(2, '0')}:00`;
  }
  const d = parseLocalDate(fechaClave);
  if (periodo === 'semana') {
    const idx = d.getDay() === 0 ? 6 : d.getDay() - 1;
    return DIAS_SEMANA_CORTOS[idx] || 'Lun';
  }
  if (periodo === 'mes') {
    return `Sem ${Math.min(5, Math.floor((d.getDate() - 1) / 7) + 1)}`;
  }
  return MESES_CORTOS[d.getMonth()] || 'Ene';
}

function initBuckets(periodo: PeriodoEstadistica): Map<string, { etiqueta: string; tickets: number; ingresos: number }> {
  const map = new Map<string, { etiqueta: string; tickets: number; ingresos: number }>();
  if (periodo === 'dia') {
    for (let h = 8; h <= 22; h += 2) {
      const label = `${String(h).padStart(2, '0')}:00`;
      map.set(label, { etiqueta: label, tickets: 0, ingresos: 0 });
    }
  } else if (periodo === 'semana') {
    DIAS_SEMANA_CORTOS.forEach((d) => map.set(d, { etiqueta: d, tickets: 0, ingresos: 0 }));
  } else if (periodo === 'mes') {
    for (let w = 1; w <= 5; w++) {
      const label = `Sem ${w}`;
      map.set(label, { etiqueta: label, tickets: 0, ingresos: 0 });
    }
  } else {
    MESES_CORTOS.forEach((m) => map.set(m, { etiqueta: m, tickets: 0, ingresos: 0 }));
  }
  return map;
}

function mergeStatsWithLocalTickets(
  remote: EstadisticasResponseDTO | null,
  localTickets: TicketRegistrado[],
  menuItems: MenuItem[],
  periodo: PeriodoEstadistica,
  fechaStr: string,
): EstadisticasResponseDTO {
  const { inicio, fin } = getDateRange(periodo, fechaStr);
  const foliosRemotos = new Set<number>(remote?.foliosIncluidos || []);

  const extraLocal = localTickets.filter((t) => {
    if (!t.fechaClave || t.fechaClave < inicio || t.fechaClave > fin) return false;
    const folioNum = parseInt(String(t.folio).replace(/\D/g, ''), 10);
    if (Number.isFinite(folioNum) && foliosRemotos.has(folioNum)) return false;
    return true;
  });

  if (remote && extraLocal.length === 0) {
    return remote;
  }

  let ingresosTotales = Number(remote?.ingresosTotales || 0);
  let propinasTotales = Number(remote?.propinasTotales || 0);
  let descuentosTotales = Number(remote?.descuentosTotales || 0);
  let totalTickets = Number(remote?.totalTickets || 0);
  let ticketsCancelados = Number(remote?.ticketsCancelados || 0);
  let unidadesVendidas = Number(remote?.unidadesVendidas || 0);

  const productosMap = new Map<
    string,
    { productoId: string; nombre: string; categoria: string; unidades: number; ingresos: number }
  >();
  (remote?.topProductos || []).forEach((p) => {
    productosMap.set(p.nombre.toLowerCase(), {
      ...p,
      ingresos: Number(p.ingresos || 0),
    });
  });
  (remote?.productosMenosVendidos || []).forEach((p) => {
    const key = p.nombre.toLowerCase();
    if (!productosMap.has(key)) {
      productosMap.set(key, { ...p, ingresos: Number(p.ingresos || 0) });
    }
  });

  const categoriasMap = new Map<string, { categoria: string; unidades: number; ingresos: number }>();
  (remote?.ventasPorCategoria || []).forEach((c) => {
    categoriasMap.set(c.categoria.toLowerCase(), {
      ...c,
      ingresos: Number(c.ingresos || 0),
    });
  });

  const metodosMap = new Map<string, { metodo: string; tickets: number; monto: number }>();
  (remote?.ventasPorMetodoPago || []).forEach((m) => {
    metodosMap.set(m.metodo, { ...m, monto: Number(m.monto || 0) });
  });

  const meserosMap = new Map<string, { nombre: string; tickets: number; ingresos: number }>();
  (remote?.rendimientoMeseros || []).forEach((m) => {
    meserosMap.set(m.nombre, { ...m, ingresos: Number(m.ingresos || 0) });
  });

  const tendenciaMap = initBuckets(periodo);
  (remote?.tendenciaTemporal || []).forEach((pt) => {
    tendenciaMap.set(pt.etiqueta, {
      etiqueta: pt.etiqueta,
      tickets: Number(pt.tickets || 0),
      ingresos: Number(pt.ingresos || 0),
    });
  });

  const menuByName = new Map<string, MenuItem>();
  menuItems.forEach((m) => menuByName.set(m.name.trim().toLowerCase(), m));

  for (const t of extraLocal) {
    if (t.estado === 'Cancelado') {
      ticketsCancelados += 1;
      continue;
    }

    totalTickets += 1;
    ingresosTotales += Number(t.total || 0);
    propinasTotales += Number(t.propina || 0);
    descuentosTotales += Number(t.descuento || 0);

    const metodoKey = t.pago || 'Efectivo';
    const met = metodosMap.get(metodoKey) || { metodo: metodoKey, tickets: 0, monto: 0 };
    met.tickets += 1;
    met.monto += Number(t.total || 0);
    metodosMap.set(metodoKey, met);

    const meseroNombre = t.mesero || 'Sin asignar';
    const mes = meserosMap.get(meseroNombre) || { nombre: meseroNombre, tickets: 0, ingresos: 0 };
    mes.tickets += 1;
    mes.ingresos += Number(t.total || 0);
    meserosMap.set(meseroNombre, mes);

    const bucket = resolveBucketForTicket(periodo, t.fechaClave, t.hora);
    const pt = tendenciaMap.get(bucket) || { etiqueta: bucket, tickets: 0, ingresos: 0 };
    pt.tickets += 1;
    pt.ingresos += Number(t.total || 0);
    tendenciaMap.set(bucket, pt);

    for (const linea of t.lineas || []) {
      const qty = Number(linea.cantidad || 0);
      if (qty <= 0) continue;
      const montoLinea = qty * Number(linea.precioUnitario || 0);
      const nombre = linea.nombre || 'Producto';
      const menuMatch = menuByName.get(nombre.trim().toLowerCase());
      const categoria = menuMatch?.category || 'General';
      const prodKey = nombre.trim().toLowerCase();

      unidadesVendidas += qty;

      const prod = productosMap.get(prodKey) || {
        productoId: menuMatch?.id || prodKey,
        nombre,
        categoria,
        unidades: 0,
        ingresos: 0,
      };
      prod.unidades += qty;
      prod.ingresos += montoLinea;
      productosMap.set(prodKey, prod);

      const catKey = categoria.toLowerCase();
      const cat = categoriasMap.get(catKey) || { categoria, unidades: 0, ingresos: 0 };
      cat.unidades += qty;
      cat.ingresos += montoLinea;
      categoriasMap.set(catKey, cat);
    }
  }

  const allProds = Array.from(productosMap.values());
  const descProds = [...allProds].sort((a, b) => b.unidades - a.unidades || b.ingresos - a.ingresos);
  const ascProds = [...allProds].sort((a, b) => a.unidades - b.unidades || a.ingresos - b.ingresos);

  return {
    periodo,
    fechaInicio: inicio,
    fechaFin: fin,
    ingresosTotales: Number(ingresosTotales.toFixed(2)),
    propinasTotales: Number(propinasTotales.toFixed(2)),
    descuentosTotales: Number(descuentosTotales.toFixed(2)),
    totalTickets,
    ticketsCancelados,
    ticketPromedio: totalTickets > 0 ? Number((ingresosTotales / totalTickets).toFixed(2)) : 0,
    unidadesVendidas,
    foliosIncluidos: Array.from(foliosRemotos),
    productoMasVendido: descProds[0] || null,
    productoMenosVendido: ascProds[0] || null,
    topProductos: descProds.slice(0, 6),
    productosMenosVendidos: ascProds.slice(0, 5),
    ventasPorCategoria: Array.from(categoriasMap.values()).sort((a, b) => b.ingresos - a.ingresos),
    ventasPorMetodoPago: Array.from(metodosMap.values()).sort((a, b) => b.monto - a.monto),
    rendimientoMeseros: Array.from(meserosMap.values()).sort((a, b) => b.ingresos - a.ingresos),
    tendenciaTemporal: Array.from(tendenciaMap.values()),
  };
}

export const EstadisticasView: React.FC = () => {
  const { ticketsRegistrados, menuItems } = useApp();
  const hoyStr = useMemo(() => toLocalDateKey(new Date()), []);

  const [periodo, setPeriodo] = useState<PeriodoEstadistica>('dia');
  const [fecha, setFecha] = useState<string>(hoyStr);
  const [remoteStats, setRemoteStats] = useState<EstadisticasResponseDTO | null>(null);
  const [cargando, setCargando] = useState<boolean>(false);

  const cargarEstadisticas = useCallback(async () => {
    setCargando(true);
    try {
      const data = await estadisticaService.obtener(periodo, fecha);
      setRemoteStats(data);
    } catch {
      setRemoteStats(null);
    } finally {
      setCargando(false);
    }
  }, [periodo, fecha]);

  useEffect(() => {
    cargarEstadisticas();
  }, [cargarEstadisticas]);

  const stats = useMemo(
    () => mergeStatsWithLocalTickets(remoteStats, ticketsRegistrados, menuItems, periodo, fecha),
    [remoteStats, ticketsRegistrados, menuItems, periodo, fecha],
  );

  const rangoTexto = useMemo(
    () => formatRangeLabel(periodo, stats.fechaInicio, stats.fechaFin),
    [periodo, stats.fechaInicio, stats.fechaFin],
  );

  const maxTendencia = useMemo(
    () => Math.max(1, ...stats.tendenciaTemporal.map((p) => Number(p.ingresos || 0))),
    [stats.tendenciaTemporal],
  );

  const picoTendencia = useMemo(() => {
    const conVentas = stats.tendenciaTemporal.filter((p) => Number(p.ingresos || 0) > 0);
    if (conVentas.length === 0) return null;
    return conVentas.reduce((best, cur) => (cur.ingresos > best.ingresos ? cur : best), conVentas[0]);
  }, [stats.tendenciaTemporal]);

  const maxTopUnidades = useMemo(
    () => Math.max(1, ...stats.topProductos.map((p) => p.unidades)),
    [stats.topProductos],
  );

  const totalCategoriasIngresos = useMemo(
    () => Math.max(1, stats.ventasPorCategoria.reduce((s, c) => s + Number(c.ingresos || 0), 0)),
    [stats.ventasPorCategoria],
  );

  const totalMetodosMonto = useMemo(
    () => Math.max(1, stats.ventasPorMetodoPago.reduce((s, m) => s + Number(m.monto || 0), 0)),
    [stats.ventasPorMetodoPago],
  );

  const renderMetodoIcon = (metodo: string) => {
    const lower = metodo.toLowerCase();
    if (lower.includes('tarj')) return <CreditCard className="w-4 h-4 text-[#2563EB]" />;
    if (lower.includes('trans')) return <QrCode className="w-4 h-4 text-[#7C3AED]" />;
    return <Banknote className="w-4 h-4 text-[#059669]" />;
  };

  return (
    <AdminLayout sidebarSubTitle="ESTADÍSTICAS" breadcrumbTitle="Estadísticas de la Cafetería">
      {/* Encabezado y Controles de Periodo */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-[#1E110A] tracking-tight">
            Estadísticas y Rendimiento
          </h2>
          <p className="text-xs text-[#786B63] font-medium mt-0.5 capitalize">
            {rangoTexto}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Selector de periodo */}
          <div className="inline-flex bg-white border border-[#E5DCD3] rounded-xl p-1 shadow-2xs">
            {PERIODOS.map((p) => {
              const active = periodo === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPeriodo(p.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    active
                      ? 'bg-[#3E2723] text-white shadow-2xs'
                      : 'text-[#786B63] hover:text-[#1E110A]'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          {/* Selector de fecha */}
          <div className="flex items-center gap-1.5 bg-white border border-[#E5DCD3] rounded-xl px-3 py-1.5 shadow-2xs">
            <Calendar className="w-3.5 h-3.5 text-[#8B4513]" />
            <input
              type="date"
              value={fecha}
              onChange={(e) => e.target.value && setFecha(e.target.value)}
              className="text-xs font-bold text-[#1E110A] bg-transparent focus:outline-none"
            />
          </div>

          {fecha !== hoyStr && (
            <button
              type="button"
              onClick={() => setFecha(hoyStr)}
              className="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-xs font-bold text-[#8B4513] transition-colors"
            >
              Hoy
            </button>
          )}

          <button
            type="button"
            onClick={cargarEstadisticas}
            disabled={cargando}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-[#FAF8F5] border border-[#E5DCD3] text-xs font-bold text-[#1E110A] transition-colors shadow-2xs disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#DF7B1B] ${cargando ? 'animate-spin' : ''}`} />
            <span>Actualizar</span>
          </button>
        </div>
      </div>

      {/* KPIs Principales */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl border border-[#E5DCD3] p-3.5 sm:p-5 shadow-2xs min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#8C7D73] truncate">
              Ingresos Totales
            </span>
            <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-emerald-50 text-[#059669] flex items-center justify-center shrink-0">
              <DollarSign className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </span>
          </div>
          <p className="text-lg sm:text-2xl font-black text-[#1E110A] mt-2 truncate">
            ${formatDecimal(stats.ingresosTotales)}
          </p>
          <p className="text-[10px] sm:text-[11px] text-[#059669] font-semibold mt-1 truncate">
            +${formatDecimal(stats.propinasTotales)} en propinas
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E5DCD3] p-3.5 sm:p-5 shadow-2xs min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#8C7D73] truncate">
              Comandas Pagadas
            </span>
            <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-amber-50 text-[#D97706] flex items-center justify-center shrink-0">
              <ReceiptText className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </span>
          </div>
          <p className="text-lg sm:text-2xl font-black text-[#1E110A] mt-2">{stats.totalTickets}</p>
          <p className="text-[10px] sm:text-[11px] text-[#8C7D73] font-medium mt-1 truncate">
            {stats.ticketsCancelados > 0
              ? `${stats.ticketsCancelados} cancelado(s) en el periodo`
              : 'Sin tickets cancelados'}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E5DCD3] p-3.5 sm:p-5 shadow-2xs min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#8C7D73] truncate">
              Ticket Promedio
            </span>
            <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0">
              <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </span>
          </div>
          <p className="text-lg sm:text-2xl font-black text-[#1E110A] mt-2 truncate">
            ${formatDecimal(stats.ticketPromedio)}
          </p>
          <p className="text-[10px] sm:text-[11px] text-[#8C7D73] font-medium mt-1 truncate">
            Descuentos: ${formatDecimal(stats.descuentosTotales)}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E5DCD3] p-3.5 sm:p-5 shadow-2xs min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#8C7D73] truncate">
              Unidades Vendidas
            </span>
            <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-[#FAF2E8] text-[#8B4513] flex items-center justify-center shrink-0">
              <ShoppingBag className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black text-[#1E110A] mt-2">{stats.unidadesVendidas}</p>
          <p className="text-[11px] text-[#8C7D73] font-medium mt-1">
            {stats.totalTickets > 0
              ? `${(stats.unidadesVendidas / stats.totalTickets).toFixed(1)} artículos / ticket`
              : 'Sin artículos vendidos'}
          </p>
        </div>
      </div>

      {/* Producto Más Vendido vs Menos Vendido */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border-2 border-[#A7F3D0] p-5 shadow-2xs flex items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#ECFDF5] text-[#047857] text-[10px] font-black uppercase tracking-wider">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Alimento / Producto más vendido</span>
            </div>
            {stats.productoMasVendido ? (
              <>
                <h3 className="text-lg font-black text-[#1E110A] truncate">
                  {stats.productoMasVendido.nombre}
                </h3>
                <p className="text-xs text-[#786B63] font-medium">
                  Categoría: <span className="font-bold text-[#1E110A]">{stats.productoMasVendido.categoria}</span>
                </p>
                <div className="flex items-center gap-4 pt-1 text-xs">
                  <span className="font-black text-[#047857]">
                    {stats.productoMasVendido.unidades} uds. vendidas
                  </span>
                  <span className="font-bold text-[#1E110A]">
                    ${formatDecimal(stats.productoMasVendido.ingresos)} MXN
                  </span>
                </div>
              </>
            ) : (
              <p className="text-xs text-[#8C7D73] pt-2">
                No hay ventas registradas en este periodo.
              </p>
            )}
          </div>
          <div className="w-11 h-11 rounded-2xl bg-[#ECFDF5] text-[#059669] flex items-center justify-center shrink-0">
            <Award className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border-2 border-[#FDE68A] p-5 shadow-2xs flex items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FFFBEB] text-[#B45309] text-[10px] font-black uppercase tracking-wider">
              <TrendingDown className="w-3.5 h-3.5" />
              <span>Alimento / Producto menos vendido</span>
            </div>
            {stats.productoMenosVendido ? (
              <>
                <h3 className="text-lg font-black text-[#1E110A] truncate">
                  {stats.productoMenosVendido.nombre}
                </h3>
                <p className="text-xs text-[#786B63] font-medium">
                  Categoría: <span className="font-bold text-[#1E110A]">{stats.productoMenosVendido.categoria}</span>
                </p>
                <div className="flex items-center gap-4 pt-1 text-xs">
                  <span className="font-black text-[#B45309]">
                    {stats.productoMenosVendido.unidades} ud(s). vendidas
                  </span>
                  <span className="font-bold text-[#1E110A]">
                    ${formatDecimal(stats.productoMenosVendido.ingresos)} MXN
                  </span>
                </div>
              </>
            ) : (
              <p className="text-xs text-[#8C7D73] pt-2">
                No hay ventas registradas en este periodo.
              </p>
            )}
          </div>
          <div className="w-11 h-11 rounded-2xl bg-[#FFFBEB] text-[#D97706] flex items-center justify-center shrink-0">
            <Coffee className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Gráfica de Tendencia Temporal */}
      <div className="bg-white rounded-2xl border border-[#E5DCD3] p-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div>
            <h3 className="text-sm font-black text-[#1E110A] flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#DF7B1B]" />
              <span>
                {periodo === 'dia'
                  ? 'Ventas por Franja Horaria'
                  : periodo === 'semana'
                    ? 'Ventas por Día de la Semana'
                    : periodo === 'mes'
                      ? 'Ventas por Semana del Mes'
                      : 'Ventas Mensuales del Año'}
              </span>
            </h3>
            <p className="text-[11px] text-[#8C7D73] mt-0.5">
              Distribución de ingresos en MXN a lo largo del periodo seleccionado
            </p>
          </div>
          {picoTendencia && (
            <span className="px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-bold text-[#8B4513]">
              Pico: {picoTendencia.etiqueta} (${formatDecimal(picoTendencia.ingresos)})
            </span>
          )}
        </div>

        <div className="h-48 flex items-end gap-2 sm:gap-3 pt-4">
          {stats.tendenciaTemporal.map((pt) => {
            const pct = Math.max(4, Math.round((Number(pt.ingresos || 0) / maxTendencia) * 100));
            const isPeak = picoTendencia?.etiqueta === pt.etiqueta && pt.ingresos > 0;
            return (
              <div
                key={pt.etiqueta}
                className="flex-1 flex flex-col items-center justify-end h-full group min-w-0"
              >
                <span className="text-[10px] font-bold text-[#786B63] mb-1 truncate opacity-80 group-hover:opacity-100">
                  {pt.ingresos > 0 ? `$${Math.round(pt.ingresos)}` : ''}
                </span>
                <div className="w-full max-w-[44px] h-32 bg-[#FAF8F5] rounded-xl flex items-end overflow-hidden border border-[#EFE6DA]">
                  <div
                    style={{ height: `${pt.ingresos > 0 ? pct : 0}%` }}
                    title={`${pt.etiqueta}: $${formatDecimal(pt.ingresos)} (${pt.tickets} tickets)`}
                    className={`w-full rounded-t-lg transition-all duration-300 ${
                      isPeak
                        ? 'bg-[#D97706]'
                        : 'bg-[#7B3F00]/80 group-hover:bg-[#7B3F00]'
                    }`}
                  />
                </div>
                <span className="text-[10px] font-bold text-[#786B63] mt-2 truncate">
                  {pt.etiqueta}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Top Productos y Ventas por Categoría */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-[#E5DCD3] p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-[#1E110A]">Top Productos Más Vendidos</h3>
            <span className="text-[11px] font-semibold text-[#8C7D73]">
              Por unidades vendidas
            </span>
          </div>

          {stats.topProductos.length === 0 ? (
            <p className="text-xs text-[#8C7D73] py-6 text-center">
              Sin productos vendidos en este periodo.
            </p>
          ) : (
            <div className="space-y-3">
              {stats.topProductos.map((prod, idx) => {
                const widthPct = Math.max(8, Math.round((prod.unidades / maxTopUnidades) * 100));
                return (
                  <div key={`${prod.productoId}-${idx}`} className="space-y-1">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="font-bold text-[#1E110A] truncate">
                        {idx + 1}. {prod.nombre}
                      </span>
                      <span className="text-[#786B63] font-semibold shrink-0">
                        <strong className="text-[#1E110A]">{prod.unidades} uds</strong> · $
                        {formatDecimal(prod.ingresos)}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#FAF8F5] overflow-hidden">
                      <div
                        style={{ width: `${widthPct}%` }}
                        className={`h-full rounded-full ${
                          idx === 0 ? 'bg-[#059669]' : 'bg-[#DF7B1B]'
                        }`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-[#E5DCD3] p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-[#1E110A]">Ventas por Categoría</h3>
            <span className="text-[11px] font-semibold text-[#8C7D73]">
              Participación en ingresos
            </span>
          </div>

          {stats.ventasPorCategoria.length === 0 ? (
            <p className="text-xs text-[#8C7D73] py-6 text-center">
              Sin categorías registradas en este periodo.
            </p>
          ) : (
            <div className="space-y-3">
              {stats.ventasPorCategoria.map((cat) => {
                const share = Math.round((Number(cat.ingresos || 0) / totalCategoriasIngresos) * 100);
                return (
                  <div key={cat.categoria} className="space-y-1">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="font-bold text-[#1E110A] truncate">{cat.categoria}</span>
                      <span className="text-[#786B63] font-semibold shrink-0">
                        {cat.unidades} uds · <strong className="text-[#1E110A]">${formatDecimal(cat.ingresos)}</strong> ({share}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#FAF8F5] overflow-hidden">
                      <div
                        style={{ width: `${Math.max(5, share)}%` }}
                        className="h-full rounded-full bg-[#3E2723]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Métodos de Pago y Rendimiento por Mesero */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-[#E5DCD3] p-5 shadow-2xs space-y-4">
          <h3 className="text-sm font-black text-[#1E110A]">Distribución por Método de Pago</h3>

          {stats.ventasPorMetodoPago.length === 0 ? (
            <p className="text-xs text-[#8C7D73] py-6 text-center">
              Sin cobros registrados en este periodo.
            </p>
          ) : (
            <div className="space-y-3">
              {stats.ventasPorMetodoPago.map((m) => {
                const pct = Math.round((Number(m.monto || 0) / totalMetodosMonto) * 100);
                return (
                  <div
                    key={m.metodo}
                    className="p-3 rounded-xl bg-[#FAF8F5] border border-[#EFE6DA] flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-white border border-[#E5DCD3] flex items-center justify-center">
                        {renderMetodoIcon(m.metodo)}
                      </div>
                      <div>
                        <p className="text-xs font-black text-[#1E110A]">{m.metodo}</p>
                        <p className="text-[11px] text-[#8C7D73]">{m.tickets} ticket(s)</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-black text-[#1E110A]">
                        ${formatDecimal(m.monto)}
                      </p>
                      <p className="text-[10px] font-bold text-[#8B4513]">{pct}% del total</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-[#E5DCD3] p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-[#1E110A] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#8B4513]" />
              <span>Desempeño por Mesero</span>
            </h3>
            <span className="text-[11px] font-semibold text-[#8C7D73]">Comandas e ingresos</span>
          </div>

          {stats.rendimientoMeseros.length === 0 ? (
            <p className="text-xs text-[#8C7D73] py-6 text-center">
              Sin ventas por mesero en este periodo.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#EFE6DA] text-[10px] uppercase tracking-wider text-[#8C7D73]">
                    <th className="pb-2 font-black">Mesero</th>
                    <th className="pb-2 font-black text-center">Tickets</th>
                    <th className="pb-2 font-black text-right">Promedio</th>
                    <th className="pb-2 font-black text-right">Ingresos</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5EFEB]">
                  {stats.rendimientoMeseros.map((ms) => {
                    const prom = ms.tickets > 0 ? ms.ingresos / ms.tickets : 0;
                    return (
                      <tr key={ms.nombre}>
                        <td className="py-2.5 font-bold text-[#1E110A]">{ms.nombre}</td>
                        <td className="py-2.5 text-center font-semibold text-[#786B63]">
                          {ms.tickets}
                        </td>
                        <td className="py-2.5 text-right text-[#786B63]">
                          ${formatDecimal(prom)}
                        </td>
                        <td className="py-2.5 text-right font-black text-[#059669]">
                          ${formatDecimal(ms.ingresos)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
};
