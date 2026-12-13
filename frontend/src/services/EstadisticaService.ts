import { ApiClient } from './ApiClient';

export type PeriodoEstadistica = 'dia' | 'semana' | 'mes' | 'anio';

export interface ProductoEstadisticaDTO {
  productoId: string;
  nombre: string;
  categoria: string;
  unidades: number;
  ingresos: number;
}

export interface CategoriaEstadisticaDTO {
  categoria: string;
  unidades: number;
  ingresos: number;
}

export interface MetodoPagoEstadisticaDTO {
  metodo: string;
  tickets: number;
  monto: number;
}

export interface MeseroEstadisticaDTO {
  nombre: string;
  tickets: number;
  ingresos: number;
}

export interface TendenciaPuntoDTO {
  etiqueta: string;
  tickets: number;
  ingresos: number;
}

export interface EstadisticasResponseDTO {
  periodo: PeriodoEstadistica;
  fechaInicio: string;
  fechaFin: string;
  ingresosTotales: number;
  propinasTotales: number;
  descuentosTotales: number;
  totalTickets: number;
  ticketsCancelados: number;
  ticketPromedio: number;
  unidadesVendidas: number;
  foliosIncluidos: number[];
  productoMasVendido: ProductoEstadisticaDTO | null;
  productoMenosVendido: ProductoEstadisticaDTO | null;
  topProductos: ProductoEstadisticaDTO[];
  productosMenosVendidos: ProductoEstadisticaDTO[];
  ventasPorCategoria: CategoriaEstadisticaDTO[];
  ventasPorMetodoPago: MetodoPagoEstadisticaDTO[];
  rendimientoMeseros: MeseroEstadisticaDTO[];
  tendenciaTemporal: TendenciaPuntoDTO[];
}

export class EstadisticaService extends ApiClient {
  async obtener(periodo: PeriodoEstadistica, fecha: string): Promise<EstadisticasResponseDTO> {
    return this.get<EstadisticasResponseDTO>('/estadisticas', {
      params: { periodo, fecha },
    });
  }
}

export const estadisticaService = new EstadisticaService();
