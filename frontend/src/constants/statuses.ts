import { TableStatus } from '../types';

export const TABLE_STATUS = {
  DISPONIBLE: 'Limpia / Disponible' as TableStatus,
  TOMANDO_COMANDA: 'Tomando Comanda' as TableStatus,
  CANCELACION: 'Tomando comanda por cancelación' as TableStatus,
  EN_CONSUMO: 'En Consumo' as TableStatus,
  EN_PREPARACION: 'En Preparación' as TableStatus,
  ATENDIDO: 'Atendido' as TableStatus,
  PIDIENDO_CUENTA: 'Pidiendo Cuenta' as TableStatus,
  RESERVADA: 'Reservada' as TableStatus,
} as const;

export const PRODUCT_STATUS = {
  DISPONIBLE: 'DISPONIBLE',
  AGOTADO: 'AGOTADO',
  OCULTO: 'OCULTO',
} as const;

export const ORDER_STATUS = {
  ABIERTA: 'Abierta',
  ENVIADA: 'Enviada',
  EN_PREPARACION: 'En preparación',
  LISTA: 'Lista',
  POR_COBRAR: 'Por Cobrar',
  CERRADA: 'Cerrada',
} as const;

export const KITCHEN_STATUS = {
  NUEVAS: 'Nuevas',
  EN_PREPARACION: 'En preparación',
  LISTAS: 'Listas',
  ENTREGADAS: 'Entregadas',
} as const;

export const PAYMENT_METHODS = [
  'Terminal Bancaria',
  'Efectivo en Mesa',
  'Transferencia QR / CoDi',
] as const;

export const BATTERY_THRESHOLDS = {
  CRITICAL: 10,
  LOW: 25,
} as const;

export const DESCUENTOS_PRESETS = [0, 5, 10, 15, 20] as const;
export const PROPINAS_PRESETS = [0, 10, 15] as const;

export const POLLING_INTERVALS = {
  IOT_POLL_MS: 3000,
  SYNC_POLL_MS: 2500,
  SYNC_DEBOUNCE_MS: 150,
} as const;

export const INITIAL_FOLIO_BASE = 1035;
export const DEFAULT_FALLBACK_FOLIO = 1041;
export const FONDO_CAJA_BASE = 500;
export const MAX_EFECTIVO_CONTADO = 100_000_000;
