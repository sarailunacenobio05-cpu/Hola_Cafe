import { User } from '../types';
import { ApiClient } from './ApiClient';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export class PushService extends ApiClient {
  isSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      'serviceWorker' in navigator &&
      'PushManager' in window &&
      'Notification' in window
    );
  }

  async isSubscribed(): Promise<boolean> {
    if (!this.isSupported()) return false;
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      return Boolean(sub);
    } catch {
      return false;
    }
  }

  /**
   * Si el navegador ya tenía una suscripción Push activa, la re-sincroniza con el backend
   * usando el usuario y rol actuales (evita que el botón muestre "Push ON" sin estar en BD).
   */
  async sincronizarSuscripcionExistente(user: User | null): Promise<boolean> {
    if (!this.isSupported() || !user) return false;
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (!sub) return false;

      const json = sub.toJSON();
      const endpoint = json.endpoint || sub.endpoint;
      const p256dh = json.keys?.p256dh || '';
      const auth = json.keys?.auth || '';
      if (!endpoint || !p256dh || !auth) return false;

      await this.post('/push/suscribir', {
        endpoint,
        p256dh,
        auth,
        usuarioId: user.id || null,
        rol: user.role || 'Mesero',
      });
      return true;
    } catch {
      return this.isSubscribed();
    }
  }

  async suscribirDispositivo(user: User | null): Promise<{ ok: boolean; motivo?: string }> {
    if (!this.isSupported()) {
      return {
        ok: false,
        motivo:
          'En iPhone debes abrir ¡Hola, Café! desde el ícono instalado en tu pantalla de inicio (PWA) con iOS 16.4 o superior.',
      };
    }

    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      return {
        ok: false,
        motivo: 'Permiso de notificaciones denegado en el navegador.',
      };
    }

    const keyResp = await this.get<{ publicKey: string }>('/push/vapid-public-key');
    const publicKey = keyResp?.publicKey?.trim();
    if (!publicKey) {
      return { ok: false, motivo: 'El servidor no tiene configurada la clave VAPID.' };
    }

    const reg = await navigator.serviceWorker.ready;
    let subscription = await reg.pushManager.getSubscription();
    if (!subscription) {
      subscription = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey) as unknown as BufferSource,
      });
    }

    const json = subscription.toJSON();
    const endpoint = json.endpoint || subscription.endpoint;
    const p256dh = json.keys?.p256dh || '';
    const auth = json.keys?.auth || '';

    if (!endpoint || !p256dh || !auth) {
      return { ok: false, motivo: 'No se pudieron obtener las claves de suscripción push.' };
    }

    await this.post('/push/suscribir', {
      endpoint,
      p256dh,
      auth,
      usuarioId: user?.id || null,
      rol: user?.role || 'Mesero',
    });

    return { ok: true };
  }

  async desuscribirDispositivo(): Promise<void> {
    if (!this.isSupported()) return;
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (!sub) return;
      const endpoint = sub.endpoint;
      await sub.unsubscribe();
      await this.post('/push/desuscribir', { endpoint });
    } catch {
      // Ignorar errores al desuscribir
    }
  }

  async notificarMeseros(
    titulo: string,
    mensaje: string,
    url = '/mesas',
    tag = 'holacafe-alerta',
  ): Promise<void> {
    try {
      await this.post('/push/notificar-meseros', { titulo, mensaje, url, tag });
    } catch {
      // No interrumpir flujo operativo si falla el envío push
    }
  }
}

export const pushService = new PushService();
