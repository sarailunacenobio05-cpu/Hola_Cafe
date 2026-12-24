import { ApiClient } from './ApiClient';

export interface ItemCobroPayload {
  productoId: string;
  cantidad: number;
  precioUnitario: number;
  notas?: string;
}

export interface RegistrarCobroPayload {
  mesaId: string;
  folio: number;
  subtotal: number;
  descuentoPorcentaje: number;
  propina: number;
  total: number;
  metodoPago: string;
  items: ItemCobroPayload[];
}

export class ComandaService extends ApiClient {
  async registrarCobro(payload: RegistrarCobroPayload): Promise<void> {
    await this.post('/comandas/registrar-cobro', payload);
  }
}

export const comandaService = new ComandaService();
