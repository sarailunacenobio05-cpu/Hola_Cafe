import axios, { AxiosError, AxiosInstance, AxiosRequestConfig } from 'axios';
import { STORAGE_KEYS } from '../constants';

export interface ApiErrorResponse {
  status: number;
  message: string;
  errors?: Record<string, string>;
  validaciones?: Record<string, string>;
}

export interface RespuestaPaginada<T> {
  content: T[];
  totalPages: number;
  totalElements: number;
  number: number;
}

export interface PaginatedQueryParams {
  page: number;
  size: number;
  search?: string;
  filtro?: string;
  categoria?: string;
  estado?: string;
}

function createSharedAxiosInstance(): AxiosInstance {
  const instance = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080/api',
    timeout: 10000,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  instance.interceptors.request.use((config) => {
    const token =
      localStorage.getItem(STORAGE_KEYS.TOKEN) ||
      sessionStorage.getItem(STORAGE_KEYS.TOKEN);
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  instance.interceptors.response.use(
    (response) => response,
    (error: AxiosError<ApiErrorResponse>) => {
      if (!error.response) {
        return Promise.reject({
          status: 0,
          message:
            'No se pudo conectar con el servidor. Verifica tu conexión a internet o que el backend esté activo.',
        } satisfies ApiErrorResponse);
      }

      const { status, data } = error.response;
      if (status === 401) {
        localStorage.removeItem(STORAGE_KEYS.TOKEN);
        localStorage.removeItem(STORAGE_KEYS.USER);
        sessionStorage.removeItem(STORAGE_KEYS.TOKEN);
        sessionStorage.removeItem(STORAGE_KEYS.USER);
        window.dispatchEvent(new CustomEvent('auth:unauthorized'));
      }

      return Promise.reject({
        status,
        message: data?.message || 'Ocurrió un error al procesar la solicitud.',
        errors: data?.validaciones || data?.errors,
      } satisfies ApiErrorResponse);
    },
  );

  return instance;
}

export const sharedHttpClient: AxiosInstance = createSharedAxiosInstance();

export class ApiClient {
  protected readonly http: AxiosInstance;

  constructor(httpInstance: AxiosInstance = sharedHttpClient) {
    this.http = httpInstance;
  }

  protected async get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const { data } = await this.http.get<T>(url, config);
    return data;
  }

  protected async post<T>(url: string, body?: unknown, config?: AxiosRequestConfig): Promise<T> {
    const { data } = await this.http.post<T>(url, body, config);
    return data;
  }

  protected async put<T>(url: string, body?: unknown, config?: AxiosRequestConfig): Promise<T> {
    const { data } = await this.http.put<T>(url, body, config);
    return data;
  }

  protected async patch<T>(url: string, body?: unknown, config?: AxiosRequestConfig): Promise<T> {
    const { data } = await this.http.patch<T>(url, body, config);
    return data;
  }

  protected async delete<T = void>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const { data } = await this.http.delete<T>(url, config);
    return data;
  }

  async getPaginated<T, R = unknown>(
    endpoint: string,
    params: PaginatedQueryParams,
    datosLocalesFiltrados: T[],
    mapear?: (item: R) => T,
  ): Promise<RespuestaPaginada<T>> {
    try {
      const res = await this.get<RespuestaPaginada<R>>(endpoint, { params });
      const rawContent = Array.isArray(res?.content) ? res.content : [];
      const content = mapear ? rawContent.map(mapear) : (rawContent as unknown as T[]);
      return {
        content,
        totalPages: res?.totalPages || 1,
        totalElements: res?.totalElements ?? content.length,
        number: res?.number || params.page,
      };
    } catch {
      const totalElements = datosLocalesFiltrados.length;
      const totalPages = Math.ceil(totalElements / params.size) || 1;
      const inicio = (params.page - 1) * params.size;
      const content = datosLocalesFiltrados.slice(inicio, inicio + params.size);
      return {
        content,
        totalPages,
        totalElements,
        number: params.page,
      };
    }
  }
}

export const apiClient = new ApiClient();
