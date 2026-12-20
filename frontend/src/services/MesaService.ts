import { IoTDevice, TableInfo } from '../types';
import {
  AlertaApiDTO,
  AlertaBarra,
  BotonApiDTO,
  BotonIoT,
  GuardarBotonPayload,
  GuardarMesaPayload,
  Mesa,
  MesaApiDTO,
} from '../models';
import { ApiClient, PaginatedQueryParams, RespuestaPaginada } from './ApiClient';

export class MesaService extends ApiClient {
  async listarMesasRaw(): Promise<MesaApiDTO[]> {
    const data = await this.get<MesaApiDTO[]>('/mesas');
    return Array.isArray(data) ? data : [];
  }

  async listarMesas(prevTables: TableInfo[] = [], preserveLocalStatus = false): Promise<Mesa[]> {
    const data = await this.listarMesasRaw();
    return data.map((dto) => {
      const prev = prevTables.find((t) => t.id === `M${dto.numero < 10 ? `0${dto.numero}` : dto.numero}` || t.id === dto.id);
      return Mesa.fromJson(dto, prev, preserveLocalStatus);
    });
  }

  async cambiarEstado(tableId: string, estado: string): Promise<void> {
    await this.patch(`/mesas/${encodeURIComponent(tableId)}/estado`, null, {
      params: { estado },
    });
  }

  async guardarMesa(payload: GuardarMesaPayload, editingId?: string): Promise<MesaApiDTO> {
    if (editingId) {
      return this.put<MesaApiDTO>(`/mesas/${encodeURIComponent(editingId)}`, payload);
    }
    return this.post<MesaApiDTO>('/mesas', payload);
  }

  async eliminarMesa(mesaId: string): Promise<void> {
    await this.delete(`/mesas/${encodeURIComponent(mesaId)}`);
  }

  async listarBotones(): Promise<BotonIoT[]> {
    const data = await this.get<BotonApiDTO[]>('/mesas/botones');
    if (!Array.isArray(data)) return [];
    return data.map((dto) => BotonIoT.fromJson(dto));
  }

  async listarBotonesPaginado(
    params: PaginatedQueryParams,
    localFallback: IoTDevice[],
  ): Promise<RespuestaPaginada<IoTDevice>> {
    return this.getPaginated<IoTDevice, BotonApiDTO>(
      '/mesas/botones/paginado',
      params,
      localFallback,
      (dto) => BotonIoT.fromJson(dto),
    );
  }

  async guardarBoton(payload: GuardarBotonPayload, editingId?: string): Promise<void> {
    if (editingId) {
      await this.put(`/mesas/botones/${encodeURIComponent(editingId)}`, payload);
      return;
    }
    await this.post('/mesas/botones', payload);
  }

  async eliminarBoton(botonId: string): Promise<void> {
    await this.delete(`/mesas/botones/${encodeURIComponent(botonId)}`);
  }

  async listarAlertasRaw(): Promise<AlertaApiDTO[]> {
    const data = await this.get<AlertaApiDTO[]>('/mesas/alertas');
    return Array.isArray(data) ? data : [];
  }

  async listarAlertas(): Promise<AlertaBarra[]> {
    const raw = await this.listarAlertasRaw();
    return raw
      .map((dto) => AlertaBarra.fromBackendAlerta(dto))
      .filter((a): a is AlertaBarra => a !== null);
  }

  async atenderAlerta(dbId: number): Promise<void> {
    await this.patch(`/mesas/alertas/${dbId}/atender`);
  }
}

export const mesaService = new MesaService();
