import { ActiveView, CashClosingRecord, TableInfo } from '../types';
import { DEFAULT_FALLBACK_FOLIO, INITIAL_FOLIO_BASE, STORAGE_KEYS } from '../constants';

export interface AdminNotificacion {
  id: string;
  tipo: 'bateria' | 'corte';
  titulo: string;
  mensaje: string;
  hora: string;
  vistaDestino: ActiveView;
}

export interface CorteCajaItem {
  id: string;
  fecha: string;
  fechaClave?: string;
  horaCorte?: string;
  mesero: string;
  total: number;
  tickets?: number;
}

export interface TicketLinea {
  cantidad: number;
  nombre: string;
  detalle: string;
  precioUnitario: number;
}

export interface TicketRegistrado {
  id: string;
  folio: string;
  fechaClave: string;
  hora: string;
  pago: 'Efectivo' | 'Tarjeta' | 'Transferencia';
  estado: 'Pagado' | 'Cancelado';
  mesa: string;
  mesero: string;
  personas: number;
  lineas: TicketLinea[];
  subtotal: number;
  descuento: number;
  propina: number;
  redondeo?: number;
  total: number;
  corteId?: string;
}

/**
 * Monto que entra al corte de caja: incluye consumo neto (subtotal - descuento) y redondeo,
 * pero excluye las propinas (que corresponden a los meseros).
 */
export function getMontoParaCorte(ticket: Pick<TicketRegistrado, 'total' | 'propina'>): number {
  const total = Number(ticket.total || 0);
  const propina = Number(ticket.propina || 0);
  return Number(Math.max(0, total - propina).toFixed(2));
}

export interface CorteCajaApiDTO {
  folio: string;
  fecha: string;
  responsableNombre: string;
  totalVentas: number | string;
  montoEfectivo: number | string;
  montoTarjeta: number | string;
  totalTickets: number;
}

export class CorteCaja implements CashClosingRecord {
  id: string;
  folio: string;
  date: string;
  responsible: string;
  totalSales: number;
  cashAmount: number;
  cardAmount: number;
  difference: number;
  status: 'Completado' | 'Con diferencia';
  ticketsCount: number;

  constructor(data: CashClosingRecord) {
    this.id = data.id;
    this.folio = data.folio;
    this.date = data.date;
    this.responsible = data.responsible;
    this.totalSales = data.totalSales;
    this.cashAmount = data.cashAmount;
    this.cardAmount = data.cardAmount;
    this.difference = data.difference;
    this.status = data.status;
    this.ticketsCount = data.ticketsCount;
  }

  static fromJson(dto: CorteCajaApiDTO): CorteCaja {
    return new CorteCaja({
      id: dto.folio,
      folio: dto.folio,
      date: new Date(dto.fecha).toLocaleString('es-MX'),
      responsible: dto.responsableNombre,
      totalSales: Number(dto.totalVentas),
      cashAmount: Number(dto.montoEfectivo),
      cardAmount: Number(dto.montoTarjeta),
      difference: 0,
      status: 'Completado',
      ticketsCount: dto.totalTickets,
    });
  }
}

export class TicketRegistradoModel implements TicketRegistrado {
  id: string;
  folio: string;
  fechaClave: string;
  hora: string;
  pago: 'Efectivo' | 'Tarjeta' | 'Transferencia';
  estado: 'Pagado' | 'Cancelado';
  mesa: string;
  mesero: string;
  personas: number;
  lineas: TicketLinea[];
  subtotal: number;
  descuento: number;
  propina: number;
  total: number;
  corteId?: string;

  constructor(data: TicketRegistrado) {
    this.id = data.id;
    this.folio = data.folio;
    this.fechaClave = data.fechaClave;
    this.hora = data.hora;
    this.pago = data.pago;
    this.estado = data.estado;
    this.mesa = data.mesa;
    this.mesero = data.mesero;
    this.personas = data.personas;
    this.lineas = data.lineas || [];
    this.subtotal = data.subtotal;
    this.descuento = data.descuento;
    this.propina = data.propina;
    this.total = data.total;
    this.corteId = data.corteId;
  }

  static fromJson(raw: TicketRegistrado): TicketRegistradoModel {
    return new TicketRegistradoModel(raw);
  }
}

export class FolioSequencer {
  static leerUltimoFolioGuardado(mesasActuales: TableInfo[], fallback = DEFAULT_FALLBACK_FOLIO): number {
    const maxEnMesas = mesasActuales.reduce((max, t) => {
      const f = t.currentOrder?.folio;
      return typeof f === 'number' && f >= 1000 && f < 2000 ? Math.max(max, f) : max;
    }, fallback);

    let ultimoGuardado = fallback;
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.LAST_TICKET_FOLIO);
      if (raw) {
        const parsed = parseInt(raw, 10);
        if (Number.isFinite(parsed) && parsed >= 1000) {
          ultimoGuardado = parsed;
        }
      }
    } catch { }

    return Math.max(ultimoGuardado, maxEnMesas);
  }

  static guardarUltimoFolio(folio: number): void {
    try {
      localStorage.setItem(STORAGE_KEYS.LAST_TICKET_FOLIO, String(folio));
    } catch { }
  }

  static normalizarSecuenciaTickets(lista: TicketRegistrado[]): TicketRegistrado[] {
    if (!Array.isArray(lista) || lista.length === 0) return [];
    const cronologicos = [...lista].reverse();
    const resecuenciados = cronologicos.map((t, index) => ({
      ...t,
      folio: `#${INITIAL_FOLIO_BASE + index}`,
    }));
    return resecuenciados.reverse();
  }

  static obtenerSiguienteFolioCobro(listaTickets: TicketRegistrado[]): number {
    if (!listaTickets || listaTickets.length === 0) return INITIAL_FOLIO_BASE;
    const maxFolioCobrado = listaTickets.reduce((max, t) => {
      const num = parseInt(String(t.folio || '').replace(/\D+/g, ''), 10);
      return Number.isFinite(num) && num >= INITIAL_FOLIO_BASE ? Math.max(max, num) : max;
    }, INITIAL_FOLIO_BASE - 1);
    return maxFolioCobrado + 1;
  }
}
