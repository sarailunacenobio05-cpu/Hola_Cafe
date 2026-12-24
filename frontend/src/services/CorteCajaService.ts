import { CorteCaja, CorteCajaApiDTO } from '../models';
import { ApiClient } from './ApiClient';

export interface RegistrarCortePayload {
  montoEfectivo: number;
  montoTarjeta: number;
  montoTransferenciaQr: number;
  totalTickets: number;
  observaciones?: string;
}

export class CorteCajaService extends ApiClient {
  async listar(): Promise<CorteCaja[]> {
    const data = await this.get<CorteCajaApiDTO[]>('/cortes-caja');
    if (!Array.isArray(data)) return [];
    return data.map((dto) => CorteCaja.fromJson(dto));
  }

  async registrarCorte(payload: RegistrarCortePayload): Promise<CorteCaja> {
    const dto = await this.post<CorteCajaApiDTO>('/cortes-caja', payload);
    return CorteCaja.fromJson(dto);
  }
}

export const corteCajaService = new CorteCajaService();
