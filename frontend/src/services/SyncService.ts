import { ApiClient } from './ApiClient';

export interface SyncPullResponse {
  maxVersion?: number;
  cambios?: Record<string, string>;
}

export interface SyncPushResponse {
  maxVersion?: number;
}

export class SyncService extends ApiClient {
  async obtenerCambios(sinceVersion: number): Promise<SyncPullResponse> {
    return this.get<SyncPullResponse>('/sync', {
      params: { sinceVersion },
    });
  }

  async enviarCambios(cambios: Record<string, string>): Promise<SyncPushResponse> {
    return this.put<SyncPushResponse>('/sync', { cambios });
  }
}

export const syncService = new SyncService();
