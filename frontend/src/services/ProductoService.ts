import { MenuItem } from '../types';
import { Producto, ProductoApiDTO } from '../models';
import { ApiClient, PaginatedQueryParams, RespuestaPaginada } from './ApiClient';

export interface CategoriaApiDTO {
  id: number;
  nombre: string;
  descripcion?: string;
}

export interface GuardarCategoriaPayload {
  nombre: string;
  descripcion?: string;
}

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

  async listarCategorias(): Promise<CategoriaApiDTO[]> {
    const data = await this.get<CategoriaApiDTO[]>('/productos/categorias');
    return Array.isArray(data) ? data : [];
  }

  async crearCategoria(payload: GuardarCategoriaPayload): Promise<CategoriaApiDTO> {
    return this.post<CategoriaApiDTO>('/productos/categorias', payload);
  }

  async actualizarCategoria(id: number, payload: GuardarCategoriaPayload): Promise<CategoriaApiDTO> {
    return this.put<CategoriaApiDTO>(`/productos/categorias/${id}`, payload);
  }

  async eliminarCategoria(id: number): Promise<void> {
    await this.delete(`/productos/categorias/${id}`);
  }
}

export const productoService = new ProductoService();
