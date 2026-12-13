import { ApiClient } from './ApiClient';

export interface WhatsAppTicketItemPayload {
  cantidad: number;
  nombre: string;
  importe: string;
  detalle: string;
}

export interface EnviarWhatsAppPayload {
  telefono: string;
  mensaje: string;
  enviarPdf: boolean;
  folio: string;
  mesa: string;
  mesero: string;
  metodoPago: string;
  fecha: string;
  subtotal: string;
  descuentoPct: number;
  descuento: string;
  propinaPct: number;
  propina: string | null;
  total: string;
  resumen: string;
  items: WhatsAppTicketItemPayload[];
}

export interface EnviarWhatsAppResponse {
  enviado?: boolean;
  modo?: string;
  mensaje?: string;
}

export class NotificacionService extends ApiClient {
  async enviarTicketWhatsApp(payload: EnviarWhatsAppPayload): Promise<EnviarWhatsAppResponse> {
    return this.post<EnviarWhatsAppResponse>('/notificaciones/whatsapp', payload);
  }

  buildWhatsAppWebUrl(telefonoSoloDigitos: string, mensajeTexto: string): string {
    const numeroDestino =
      telefonoSoloDigitos.length === 10 ? `52${telefonoSoloDigitos}` : telefonoSoloDigitos;
    const baseUrl = numeroDestino ? `https://wa.me/${numeroDestino}` : 'https://wa.me/';
    return `${baseUrl}?text=${encodeURIComponent(mensajeTexto)}`;
  }
}

export const notificacionService = new NotificacionService();
