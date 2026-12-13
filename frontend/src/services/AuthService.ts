import { STORAGE_KEYS } from '../constants';
import { RegistroUsuarioPayload, UsuarioApiDTO } from '../models';
import { ApiClient } from './ApiClient';
import { storageService } from './StorageService';

export interface LoginPayload {
  correo: string;
  password: string;
  remember?: boolean;
}

export interface AuthResponse {
  token: string;
  tipo: string;
  usuario: UsuarioApiDTO;
}

export interface RecuperarPasswordResponse {
  mensaje?: string;
  codigoDesarrollo?: string;
}

export interface RestablecerPasswordPayload {
  correo: string;
  codigo: string;
  nuevaPassword: string;
}

export class AuthService extends ApiClient {
  private persistSession(data: AuthResponse, remember: boolean, emailToRemember?: string): void {
    const storage = remember ? localStorage : sessionStorage;
    storageService.clearFromBoth([STORAGE_KEYS.TOKEN, STORAGE_KEYS.USER]);
    storage.setItem(STORAGE_KEYS.TOKEN, data.token);
    storage.setItem(STORAGE_KEYS.USER, JSON.stringify(data.usuario));
    if (remember && emailToRemember) {
      storageService.setString(STORAGE_KEYS.REMEMBERED_EMAIL, emailToRemember.trim().toLowerCase());
    } else if (!remember) {
      storageService.remove(STORAGE_KEYS.REMEMBERED_EMAIL);
    }
  }

  async login(payload: LoginPayload): Promise<AuthResponse> {
    const data = await this.post<AuthResponse>('/auth/login', {
      correo: payload.correo,
      password: payload.password,
    });
    this.persistSession(data, Boolean(payload.remember), payload.correo);
    return data;
  }

  async loginWithGoogle(credential: string, remember = true): Promise<AuthResponse> {
    const data = await this.post<AuthResponse>('/auth/google', { credential });
    this.persistSession(data, remember, data.usuario?.correo);
    return data;
  }

  async registrarUsuario(payload: RegistroUsuarioPayload): Promise<UsuarioApiDTO> {
    return this.post<UsuarioApiDTO>('/auth/registro', payload);
  }

  async solicitarRecuperacion(correo: string): Promise<RecuperarPasswordResponse> {
    return this.post<RecuperarPasswordResponse>('/auth/recuperar-password', { correo });
  }

  async restablecerPassword(payload: RestablecerPasswordPayload): Promise<void> {
    await this.post('/auth/restablecer-password', payload);
  }

  getRememberedEmail(): string {
    return storageService.getString(STORAGE_KEYS.REMEMBERED_EMAIL, '');
  }

  clearRememberedEmail(): void {
    storageService.remove(STORAGE_KEYS.REMEMBERED_EMAIL);
  }

  logout(): void {
    const token = this.getToken();
    if (token) {
      this.post('/auth/logout').catch(() => {});
    }
    storageService.clearFromBoth([STORAGE_KEYS.TOKEN, STORAGE_KEYS.USER]);
  }

  getUsuarioActual(): UsuarioApiDTO | null {
    const stored = storageService.getSessionOrLocalString(STORAGE_KEYS.USER);
    if (!stored) return null;
    try {
      return JSON.parse(stored) as UsuarioApiDTO;
    } catch {
      return null;
    }
  }

  getToken(): string | null {
    return storageService.getSessionOrLocalString(STORAGE_KEYS.TOKEN);
  }
}

export const authService = new AuthService();
