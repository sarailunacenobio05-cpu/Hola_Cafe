import { User } from '../types';
import { ActualizarUsuarioPayload, Usuario, UsuarioApiDTO } from '../models';
import { ApiClient, PaginatedQueryParams, RespuestaPaginada } from './ApiClient';

export class UsuarioService extends ApiClient {
  async listar(): Promise<Usuario[]> {
    const data = await this.get<UsuarioApiDTO[]>('/usuarios');
    if (!Array.isArray(data)) return [];
    return data.map((dto) => Usuario.fromJson(dto));
  }

  async listarPaginado(
    params: PaginatedQueryParams,
    localFallback: User[],
  ): Promise<RespuestaPaginada<User>> {
    return this.getPaginated<User, UsuarioApiDTO>(
      '/usuarios/paginado',
      params,
      localFallback,
      (dto) => Usuario.fromJson(dto),
    );
  }

  async actualizar(userId: string, payload: ActualizarUsuarioPayload): Promise<Usuario> {
    const data = await this.put<UsuarioApiDTO>(
      `/usuarios/${encodeURIComponent(userId)}`,
      payload,
    );
    return Usuario.fromJson(data);
  }

  async actualizarRol(userId: string, rolId: number): Promise<Usuario> {
    const data = await this.patch<UsuarioApiDTO>(`/usuarios/${userId}/rol`, null, {
      params: { rolId },
    });
    return Usuario.fromJson(data);
  }

  async eliminar(userId: string): Promise<void> {
    await this.delete(`/usuarios/${encodeURIComponent(userId)}`);
  }

  async alternarEstado(userId: string): Promise<void> {
    await this.patch(`/usuarios/${userId}/estado`);
  }
}

export const usuarioService = new UsuarioService();
