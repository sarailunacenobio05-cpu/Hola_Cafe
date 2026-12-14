import { ApiClient } from './ApiClient';
import {
  PrintableRevisionTicketData,
  PrintableThermalTicketData,
} from './TicketPrintService';

export const PRINT_STATION_STORAGE_KEY = 'holacafe_print_station_enabled';
export const PRINT_STATION_EVENT = 'holacafe:print-station-changed';

export type TipoTrabajoImpresion = 'THERMAL' | 'REVISION' | 'CORTE';

export interface TrabajoImpresionDTO {
  id: string;
  tipo: TipoTrabajoImpresion;
  folio: string;
  solicitadoPor: string;
  payloadJson: string;
  estado: 'PENDIENTE' | 'IMPRESO';
  creadoEn: string;
}

export class ImpresionService extends ApiClient {
  isPrintStationEnabled(): boolean {
    try {
      return localStorage.getItem(PRINT_STATION_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  }

  setPrintStationEnabled(enabled: boolean): void {
    try {
      localStorage.setItem(PRINT_STATION_STORAGE_KEY, enabled ? 'true' : 'false');
    } catch {
      // Ignorar errores de almacenamiento
    }
    window.dispatchEvent(new CustomEvent<boolean>(PRINT_STATION_EVENT, { detail: enabled }));
  }

  async encolarThermal(
    data: PrintableThermalTicketData,
    solicitadoPor?: string,
  ): Promise<TrabajoImpresionDTO> {
    return this.post<TrabajoImpresionDTO>('/impresion/encolar', {
      tipo: 'THERMAL',
      folio: String(data.folio),
      solicitadoPor: solicitadoPor || data.mesero,
      payloadJson: JSON.stringify(data),
    });
  }

  async encolarRevision(
    data: PrintableRevisionTicketData,
    solicitadoPor?: string,
  ): Promise<TrabajoImpresionDTO> {
    return this.post<TrabajoImpresionDTO>('/impresion/encolar', {
      tipo: 'REVISION',
      folio: String(data.folio),
      solicitadoPor: solicitadoPor || data.mesero,
      payloadJson: JSON.stringify(data),
    });
  }

  async listarPendientes(): Promise<TrabajoImpresionDTO[]> {
    const data = await this.get<TrabajoImpresionDTO[]>('/impresion/pendientes');
    return Array.isArray(data) ? data : [];
  }

  async marcarCompletado(id: string): Promise<void> {
    await this.patch(`/impresion/${encodeURIComponent(id)}/completar`);
  }
}

export const impresionService = new ImpresionService();
