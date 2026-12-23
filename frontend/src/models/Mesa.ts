import { IoTDevice, TableInfo, TableOrder, TableStatus } from '../types';
import { formatMesaLabel, formatTableCodeFromNumber } from '../utils/formatters';
import { Orden } from './Orden';

export interface MesaApiDTO {
  id: string;
  numero: number;
  capacidad: number;
  estado?: string;
  meseroId?: string;
  meseroNombre?: string;
}

export interface GuardarMesaPayload {
  numero: number;
  capacidad: number;
  estado?: string;
  meseroId?: string | null;
}

export class Mesa implements TableInfo {
  id: string;
  dbId?: string;
  number: number;
  capacity: number;
  guests: number;
  waiterId: string;
  waiterName: string;
  status: TableStatus;
  hasAlert: boolean;
  alertType?: TableInfo['alertType'];
  currentOrder?: TableOrder;
  device?: IoTDevice;

  constructor(data: TableInfo & { dbId?: string }) {
    this.id = data.id;
    this.dbId = data.dbId;
    this.number = data.number;
    this.capacity = data.capacity;
    this.guests = data.guests;
    this.waiterId = data.waiterId;
    this.waiterName = data.waiterName;
    this.status = data.status;
    this.hasAlert = data.hasAlert;
    this.alertType = data.alertType;
    this.currentOrder = data.currentOrder;
    this.device = data.device;
  }

  static isStatusLibre(status?: string): boolean {
    const st = (status || '').toLowerCase();
    return (
      st.includes('limpia') ||
      st.includes('disponible') ||
      st === 'libre' ||
      st.includes('reservada')
    );
  }

  static fromJson(dto: MesaApiDTO, prevTable?: TableInfo, preserveLocalStatus = false): Mesa {
    const tableId = dto.id || formatTableCodeFromNumber(dto.numero);
    const hasLiveService =
      preserveLocalStatus &&
      (Boolean(prevTable?.currentOrder) ||
        (Boolean(prevTable?.status) && !Mesa.isStatusLibre(prevTable?.status)));

    const resolvedStatus = (
      hasLiveService && prevTable?.status
        ? prevTable.status
        : dto.estado || 'Limpia / Disponible'
    ) as TableStatus;

    return new Mesa({
      id: tableId,
      dbId: dto.id,
      number: dto.numero,
      capacity: dto.capacidad,
      status: resolvedStatus,
      guests: hasLiveService ? prevTable?.guests || 0 : 0,
      waiterId: hasLiveService ? prevTable?.waiterId || dto.meseroId || '' : dto.meseroId || '',
      waiterName: hasLiveService
        ? prevTable?.waiterName || dto.meseroNombre || ''
        : dto.meseroNombre || '',
      hasAlert: prevTable?.hasAlert ?? false,
      alertType: prevTable?.alertType,
      currentOrder: prevTable?.currentOrder,
      device: prevTable?.device,
    });
  }

  isLibre(): boolean {
    return Mesa.isStatusLibre(this.status);
  }

  hasOpenAccount(): boolean {
    return !this.isLibre() && Boolean(this.currentOrder);
  }

  hasDeliveredItems(): boolean {
    if (!this.currentOrder) return false;
    return Orden.fromJson(this.currentOrder).hasDeliveredItems();
  }

  canCharge(): boolean {
    if (!this.currentOrder) return false;
    return Orden.fromJson(this.currentOrder).hasSentOrDeliveredItems();
  }

  getOrderTotal(): number {
    if (!this.currentOrder || this.currentOrder.items.length === 0) return 0;
    return Orden.fromJson(this.currentOrder).getSubtotal();
  }

  getDisplayName(): string {
    return formatMesaLabel(this.id);
  }
}
