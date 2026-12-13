import { CorteCaja, CorteCajaApiDTO } from '../models';
import { ApiClient } from './ApiClient';

export class CorteCajaService extends ApiClient {
  async listar(): Promise<CorteCaja[]> {
    const data = await this.get<CorteCajaApiDTO[]>('/cortes-caja');
    if (!Array.isArray(data)) return [];
    return data.map((dto) => CorteCaja.fromJson(dto));
  }
}

export const corteCajaService = new CorteCajaService();
