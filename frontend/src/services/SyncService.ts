import { ApiClient } from './ApiClient';

export interface SyncPullResponse {
  maxVersion?: number;
  cambios?: Record<string, string>;
}

export interface SyncPushResponse {
  maxVersion?: number;
}

export class SyncService extends ApiClient {
  async obtenerCambios(sinceVersion: number, keys?: string[]): Promise<SyncPullResponse> {
    const params: Record<string, string | number> = { sinceVersion };
    if (keys && keys.length > 0) {
      params.keys = keys.join(',');
    }
    return this.get<SyncPullResponse>('/sync', { params });
  }

  async enviarCambios(cambios: Record<string, string>): Promise<SyncPushResponse> {
    return this.put<SyncPushResponse>('/sync', { cambios });
  }
}

export const syncService = new SyncService();
