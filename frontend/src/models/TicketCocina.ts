import { KitchenTicket } from '../types';

export type KdsStatus = 'new' | 'preparing' | 'ready' | 'delivered';
export type KdsFilter = 'all' | 'new' | 'preparing' | 'ready' | 'history';

export interface KdsNote {
  text: string;
  allergy?: boolean;
}

export interface KdsDish {
  index: number;
  quantity: number;
  name: string;
  option?: string;
  notes: KdsNote[];
  completed: boolean;
  delivered?: boolean;
}

export interface KdsOrder {
  id: string;
  table: string;
  number: string;
  waiter: string;
  createdAt: string;
  fechaClave?: string;
  closedAt?: string;
  cancelled?: boolean;
  status: KdsStatus;
  dishes: KdsDish[];
}

export class TicketCocina implements KitchenTicket {
  id: string;
  orderFolio: number;
  tableId: string;
  waiterId?: string;
  waiterName: string;
  items: KitchenTicket['items'];
  allergies: string[];
  createdAt: string;
  fechaClave?: string;
  closedAt?: string;
  cancelled?: boolean;
  elapsedMinutes: number;
  status: KitchenTicket['status'];

  constructor(data: KitchenTicket) {
    this.id = data.id;
    this.orderFolio = data.orderFolio;
    this.tableId = data.tableId;
    this.waiterId = data.waiterId;
    this.waiterName = data.waiterName;
    this.items = data.items || [];
    this.allergies = data.allergies || [];
    this.createdAt = data.createdAt;
    this.fechaClave = data.fechaClave;
    this.closedAt = data.closedAt;
    this.cancelled = data.cancelled;
    this.elapsedMinutes = data.elapsedMinutes;
    this.status = data.status;
  }

  static fromJson(raw: KitchenTicket): TicketCocina {
    return new TicketCocina(raw);
  }

  static mapToKdsStatus(status: KitchenTicket['status']): KdsStatus {
    if (status === 'En preparación') return 'preparing';
    if (status === 'Listas') return 'ready';
    if (status === 'Entregadas') return 'delivered';
    return 'new';
  }

  isReady(): boolean {
    return this.status === 'Listas';
  }

  isDelivered(): boolean {
    return this.status === 'Entregadas';
  }

  toKdsOrder(): KdsOrder {
    return {
      id: this.id,
      table: this.tableId,
      number: `#${this.orderFolio}`,
      waiter: this.waiterName || 'Mesero',
      createdAt: this.createdAt || 'Ahora',
      fechaClave: this.fechaClave,
      closedAt: this.closedAt,
      cancelled: Boolean(this.cancelled),
      status: TicketCocina.mapToKdsStatus(this.status),
      dishes: this.items.map((item, index) => {
        const notes: KdsNote[] = [];
        if (item.notes) {
          notes.push({
            text: item.notes,
            allergy: item.notes.toLowerCase().includes('alergia'),
          });
        }
        return {
          index,
          quantity: item.quantity,
          name: item.name,
          option: item.option,
          notes,
          completed: Boolean(item.completed),
          delivered: Boolean(item.delivered),
        };
      }),
    };
  }
}
