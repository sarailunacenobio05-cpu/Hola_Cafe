import { IoTDevice, TableInfo, TableOrder, TableStatus } from '../types';
import { formatMesaLabel, formatTableCodeFromNumber } from '../utils/formatters';
import { Orden } from './Orden';

export interface MesaApiDTO {
  id: string;
  numero: number;
  capacidad: number;
  estado?: string;
  meseroNombre?: string;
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
    const tableId = formatTableCodeFromNumber(dto.numero);
    const resolvedStatus = (
      preserveLocalStatus && prevTable?.status
        ? prevTable.status
        : dto.estado || 'Limpia / Disponible'
    ) as TableStatus;

    return new Mesa({
      id: tableId,
      dbId: dto.id,
      number: dto.numero,
      capacity: dto.capacidad,
      status: resolvedStatus,
      guests: prevTable?.guests || 0,
      waiterId: prevTable?.waiterId || '',
      waiterName: prevTable?.waiterName || dto.meseroNombre || '',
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

  canCharge(): boolean {
    if (!this.currentOrder) return false;
    return Orden.fromJson(this.currentOrder).hasDeliveredItems();
  }

  getOrderTotal(): number {
    if (!this.currentOrder || this.currentOrder.items.length === 0) return 0;
    return Orden.fromJson(this.currentOrder).getSubtotal();
  }

  getDisplayName(): string {
    return formatMesaLabel(this.id);
  }
}
