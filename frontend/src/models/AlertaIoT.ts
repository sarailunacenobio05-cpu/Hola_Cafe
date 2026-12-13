import { IoTDevice, User } from '../types';
import { BATTERY_THRESHOLDS } from '../constants';
import { formatTableCodeFromNumber, formatTimeShort } from '../utils/formatters';

export interface BotonApiDTO {
  id: string;
  nombre?: string;
  mesaId?: string;
  mesaNumero?: number;
  bateria?: number;
  estado?: string;
}

export interface GuardarBotonPayload {
  id: string;
  nombre: string;
  mesaId: string | null;
  bateria: number;
  estado: string;
}

export interface AlertaApiDTO {
  id: number;
  estado: boolean;
  mesaNumero?: number;
  mesaId?: string;
  fecha?: string;
}

export interface BarAlert {
  id: string;
  dbId?: number;
  tableId: string;
  message: string;
  time: string;
  tipo?: 'boton' | 'cocina' | 'cocina-cancelacion';
  waiterId?: string;
  waiterName?: string;
}

export class BotonIoT implements IoTDevice {
  id: string;
  name: string;
  tableId: string;
  batteryPercentage: number;
  status: IoTDevice['status'];
  lastConnection: string;
  alertActive?: boolean;

  constructor(data: IoTDevice) {
    this.id = data.id;
    this.name = data.name;
    this.tableId = data.tableId;
    this.batteryPercentage = data.batteryPercentage;
    this.status = data.status;
    this.lastConnection = data.lastConnection;
    this.alertActive = data.alertActive;
  }

  static computeStatus(estado?: string, bateria?: number): IoTDevice['status'] {
    if (estado === 'Sin conexión') return 'Sin conexión';
    const pct = Number(bateria ?? 100);
    if (pct <= BATTERY_THRESHOLDS.CRITICAL) return 'Batería crítica';
    if (pct <= BATTERY_THRESHOLDS.LOW) return 'Batería baja';
    if (estado === 'ONLINE' || estado === 'En línea') return 'En línea';
    return 'Sin conexión';
  }

  static fromJson(dto: BotonApiDTO): BotonIoT {
    const tableCode = dto.mesaId || (dto.mesaNumero ? formatTableCodeFromNumber(dto.mesaNumero) : '');
    const mesaNumLabel = dto.mesaNumero
      ? dto.mesaNumero < 10
        ? `0${dto.mesaNumero}`
        : String(dto.mesaNumero)
      : '';
    const defaultName = `Botón de Mesa ${mesaNumLabel}`.trim();

    return new BotonIoT({
      id: dto.id,
      name: dto.nombre || defaultName,
      tableId: tableCode,
      batteryPercentage: Number(dto.bateria ?? 100),
      status: BotonIoT.computeStatus(dto.estado, dto.bateria),
      lastConnection: dto.estado === 'Sin conexión' ? 'Sin señal' : 'En línea',
    });
  }

  static toPayload(
    botonData: Partial<IoTDevice>,
    editing: IoTDevice | null,
    existingDevices: IoTDevice[],
  ): GuardarBotonPayload {
    const maxBotonNum = existingDevices.reduce((max, d) => {
      const match = d.id.match(/(\d+)$/);
      const num = match ? parseInt(match[1], 10) : 0;
      return Number.isFinite(num) ? Math.max(max, num) : max;
    }, 3);
    const siguienteBotonId = `BOT-M${String(maxBotonNum + 1).padStart(2, '0')}`;
    const idPorMesa = botonData.tableId
      ? `BOT-${botonData.tableId.trim().toUpperCase()}`
      : siguienteBotonId;

    return {
      id: (editing ? editing.id : botonData.id || idPorMesa).trim().toUpperCase(),
      nombre: (botonData.name || 'Botón de Mesa').trim(),
      mesaId: botonData.tableId || null,
      bateria: editing ? editing.batteryPercentage : 100,
      estado: editing ? editing.status : 'En línea',
    };
  }
}

export class AlertaBarra implements BarAlert {
  id: string;
  dbId?: number;
  tableId: string;
  message: string;
  time: string;
  tipo?: BarAlert['tipo'];
  waiterId?: string;
  waiterName?: string;

  constructor(data: BarAlert) {
    this.id = data.id;
    this.dbId = data.dbId;
    this.tableId = data.tableId;
    this.message = data.message;
    this.time = data.time;
    this.tipo = data.tipo;
    this.waiterId = data.waiterId;
    this.waiterName = data.waiterName;
  }

  static fromBackendAlerta(dto: AlertaApiDTO): AlertaBarra | null {
    if (!dto.estado) return null;
    const tableId = dto.mesaNumero ? formatTableCodeFromNumber(dto.mesaNumero) : dto.mesaId;
    if (!tableId) return null;

    const hora = formatTimeShort(dto.fecha ? new Date(dto.fecha) : new Date());
    return new AlertaBarra({
      id: `db-al-${dto.id}`,
      dbId: dto.id,
      tableId,
      message: 'Llamada desde botón físico de mesa',
      time: hora,
      tipo: 'boton',
    });
  }

  isForWaiter(user: User | null): boolean {
    return esAlertaParaMesero(this, user);
  }
}

export const esAlertaParaMesero = (alerta: BarAlert, user: User | null): boolean => {
  if (alerta.tipo !== 'cocina' && alerta.tipo !== 'cocina-cancelacion') return true;
  if (!alerta.waiterId && !alerta.waiterName) return true;
  if (!user) return false;
  if (alerta.waiterId && user.id && alerta.waiterId === user.id) return true;
  if (
    alerta.waiterName &&
    user.name &&
    alerta.waiterName.trim().toLowerCase() === user.name.trim().toLowerCase()
  ) {
    return true;
  }
  return false;
};
