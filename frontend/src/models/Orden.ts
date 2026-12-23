import { MenuItem, OrderItem, TableOrder } from '../types';
import { DetalleOrden } from './DetalleOrden';

export interface OrderBreakdownOptions {
  discountPercent: number;
  tipPercent: number;
  customTipAmount?: number;
  roundUp?: boolean;
  menuItems?: MenuItem[];
}

export interface OrderBreakdownResult {
  subtotalOriginalCents: number;
  ahorroProductosCents: number;
  subtotalCents: number;
  descuentoCents: number;
  baseCents: number;
  propinaCents: number;
  redondeoPotencialCents: number;
  redondeoCents: number;
  totalCents: number;
  subtotal: number;
  descuento: number;
  base: number;
  propina: number;
  redondeo: number;
  total: number;
}

export class Orden implements TableOrder {
  id: string;
  folio: number;
  tableId: string;
  waiterId: string;
  waiterName: string;
  guestsCount: number;
  items: OrderItem[];
  createdAt: string;
  timeElapsedMinutes: number;
  status: TableOrder['status'];
  discountPercent?: number;
  tipPercent?: number;
  paymentMethod?: TableOrder['paymentMethod'];
  amountPaid?: number;
  change?: number;

  constructor(data: TableOrder) {
    this.id = data.id;
    this.folio = data.folio;
    this.tableId = data.tableId;
    this.waiterId = data.waiterId;
    this.waiterName = data.waiterName;
    this.guestsCount = data.guestsCount;
    this.items = data.items || [];
    this.createdAt = data.createdAt;
    this.timeElapsedMinutes = data.timeElapsedMinutes;
    this.status = data.status;
    this.discountPercent = data.discountPercent;
    this.tipPercent = data.tipPercent;
    this.paymentMethod = data.paymentMethod;
    this.amountPaid = data.amountPaid;
    this.change = data.change;
  }

  static fromJson(raw: TableOrder): Orden {
    return new Orden(raw);
  }

  getDetalles(): DetalleOrden[] {
    return this.items.map((item) => DetalleOrden.fromJson(item));
  }

  getPendingKitchenItems(): OrderItem[] {
    return this.items.filter((i) => !i.enviadoACocina);
  }

  getSentKitchenItems(): OrderItem[] {
    return this.items.filter((i) => Boolean(i.enviadoACocina));
  }

  hasDeliveredItems(): boolean {
    return this.items.some((i) => Boolean(i.entregado));
  }

  hasSentOrDeliveredItems(): boolean {
    return this.items.some((i) => Boolean(i.enviadoACocina) || Boolean(i.entregado));
  }

  getSubtotal(): number {
    return this.items.reduce((acc, it) => acc + it.price * it.quantity, 0);
  }

  calculateBreakdown(options: OrderBreakdownOptions): OrderBreakdownResult {
    const menuItems = options.menuItems || [];
    let subtotalOriginalCents = 0;
    let subtotalCents = 0;

    for (const item of this.items) {
      const detalle = DetalleOrden.fromJson(item);
      const menuMatch = menuItems.find((m) => m.id === item.menuItemId);
      const origUnit = detalle.getOriginalUnitPrice(menuMatch);
      const finalUnit = detalle.getEffectiveUnitPrice(menuMatch);
      subtotalOriginalCents += item.quantity * Math.round(origUnit * 100);
      subtotalCents += item.quantity * Math.round(finalUnit * 100);
    }

    const ahorroProductosCents = Math.max(0, subtotalOriginalCents - subtotalCents);
    const descuentoCents = Math.round((subtotalCents * options.discountPercent) / 100);
    const baseCents = subtotalCents - descuentoCents;
    const propinaCents =
      typeof options.customTipAmount === 'number'
        ? Math.round(options.customTipAmount * 100)
        : Math.round((baseCents * options.tipPercent) / 100);

    const totalSinRedondeoCents = baseCents + propinaCents;
    const centavosSobrantes = totalSinRedondeoCents % 100;
    const redondeoPotencialCents = centavosSobrantes > 0 ? 100 - centavosSobrantes : 0;
    const redondeoCents = options.roundUp ? redondeoPotencialCents : 0;
    const totalCents = totalSinRedondeoCents + redondeoCents;

    return {
      subtotalOriginalCents,
      ahorroProductosCents,
      subtotalCents,
      descuentoCents,
      baseCents,
      propinaCents,
      redondeoPotencialCents,
      redondeoCents,
      totalCents,
      subtotal: Number((subtotalCents / 100).toFixed(2)),
      descuento: Number((descuentoCents / 100).toFixed(2)),
      base: Number((baseCents / 100).toFixed(2)),
      propina: Number((propinaCents / 100).toFixed(2)),
      redondeo: Number((redondeoCents / 100).toFixed(2)),
      total: Number((totalCents / 100).toFixed(2)),
    };
  }
}
