import { MenuItem } from '../types';
import { Producto, ProductoApiDTO } from '../models';
import { ApiClient, PaginatedQueryParams, RespuestaPaginada } from './ApiClient';

export class ProductoService extends ApiClient {
  async listar(discountsMap: Record<string, number> = {}): Promise<Producto[]> {
    const data = await this.get<ProductoApiDTO[]>('/productos');
    if (!Array.isArray(data)) return [];
    return data.map((dto) => Producto.fromJson(dto, discountsMap));
  }

  async listarPaginado(
    params: PaginatedQueryParams,
    localFallback: MenuItem[],
    discountsMap: Record<string, number> = {},
  ): Promise<RespuestaPaginada<MenuItem>> {
    return this.getPaginated<MenuItem, ProductoApiDTO>(
      '/productos/paginado',
      params,
      localFallback,
      (dto) => Producto.fromJson(dto, discountsMap),
    );
  }

  async guardar(productData: Partial<MenuItem>, editingId?: string): Promise<void> {
    const payload = Producto.toPayload(productData);
    if (editingId) {
      await this.put(`/productos/${editingId}`, payload);
      return;
    }
    await this.post('/productos', payload);
  }

  async eliminar(id: string): Promise<void> {
    await this.delete(`/productos/${id}`);
  }
}

export const productoService = new ProductoService();
