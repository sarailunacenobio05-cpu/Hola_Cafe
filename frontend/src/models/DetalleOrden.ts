import { MenuItem, OrderItem } from '../types';
import { calculateDiscountedPrice } from '../utils/formatters';

export class DetalleOrden implements OrderItem {
  id: string;
  menuItemId: string;
  name: string;
  price: number;
  originalPrice?: number;
  discountPercent?: number;
  quantity: number;
  selectedOption?: string;
  notes?: string;
  allergies?: string[];
  enviadoACocina?: boolean;
  entregado?: boolean;

  constructor(data: OrderItem) {
    this.id = data.id;
    this.menuItemId = data.menuItemId;
    this.name = data.name;
    this.price = data.price;
    this.originalPrice = data.originalPrice;
    this.discountPercent = data.discountPercent;
    this.quantity = data.quantity;
    this.selectedOption = data.selectedOption;
    this.notes = data.notes;
    this.allergies = data.allergies;
    this.enviadoACocina = data.enviadoACocina;
    this.entregado = data.entregado;
  }

  static fromJson(raw: OrderItem): DetalleOrden {
    return new DetalleOrden(raw);
  }

  getOriginalUnitPrice(menuMatch?: MenuItem): number {
    return this.originalPrice ?? menuMatch?.price ?? this.price;
  }

  getEffectiveDiscountPercent(menuMatch?: MenuItem): number {
    return menuMatch?.discountPercent ?? this.discountPercent ?? 0;
  }

  getEffectiveUnitPrice(menuMatch?: MenuItem): number {
    const orig = this.getOriginalUnitPrice(menuMatch);
    const pct = this.getEffectiveDiscountPercent(menuMatch);
    return calculateDiscountedPrice(orig, pct);
  }

  getSubtotal(menuMatch?: MenuItem): number {
    return Number((this.getEffectiveUnitPrice(menuMatch) * this.quantity).toFixed(2));
  }

  isPendingForKitchen(): boolean {
    return !this.enviadoACocina;
  }

  isDelivered(): boolean {
    return Boolean(this.entregado);
  }
}
