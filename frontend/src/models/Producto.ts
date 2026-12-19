import { MenuItem } from '../types';
import {
  calculateDiscountedPrice,
  formatOptionWithExtraPrice,
  hasExplicitOptionPrice,
} from '../utils/formatters';

export interface ProductoApiDTO {
  id: string;
  nombre: string;
  categoria?: string;
  categoriaNombre?: string;
  descripcion?: string;
  precio: number | string;
  estado?: string;
  opciones?: Array<{ id?: number; nombre?: string; precioExtra?: number | string } | string>;
  permiteNotasCocina?: boolean;
}

export interface GuardarProductoPayload {
  nombre: string;
  descripcion: string;
  precio: number;
  categoriaNombre: string;
  estado: string;
  permiteNotasCocina: boolean;
  opciones: string[];
}

export class Producto implements MenuItem {
  id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  discountPercent?: number;
  status: 'DISPONIBLE' | 'AGOTADO' | 'OCULTO';
  options?: string[];
  allowKitchenNotes?: boolean;
  image?: string;

  constructor(data: MenuItem) {
    this.id = data.id;
    this.name = data.name;
    this.category = data.category;
    this.description = data.description;
    this.price = data.price;
    this.discountPercent = data.discountPercent ?? 0;
    this.status = data.status;
    this.options = data.options;
    this.allowKitchenNotes = data.allowKitchenNotes;
    this.image = data.image;
  }

  static fromJson(dto: ProductoApiDTO, discountsMap: Record<string, number> = {}): Producto {
    const opciones = Array.isArray(dto.opciones)
      ? dto.opciones
          .map((o) => {
            if (typeof o === 'string') return o.trim();
            const rawName = (o?.nombre || '').trim();
            if (!rawName) return '';
            const extra = Number(o?.precioExtra ?? 0);
            if (!hasExplicitOptionPrice(rawName)) {
              if (Number.isFinite(extra) && extra > 0) {
                return formatOptionWithExtraPrice(rawName, extra);
              }
              if (rawName.toLowerCase().startsWith('extra:') && extra === 0) {
                return formatOptionWithExtraPrice(rawName, 0, true);
              }
            }
            return rawName;
          })
          .filter(Boolean)
      : [];

    return new Producto({
      id: dto.id,
      name: dto.nombre,
      category: dto.categoria || dto.categoriaNombre || 'Sin categoría',
      description: dto.descripcion || '',
      price: Number(dto.precio),
      discountPercent: discountsMap[dto.id] || 0,
      status: (dto.estado as MenuItem['status']) || 'DISPONIBLE',
      options: opciones,
      allowKitchenNotes: Boolean(dto.permiteNotasCocina),
    });
  }

  static toPayload(data: Partial<MenuItem>): GuardarProductoPayload {
    return {
      nombre: data.name || 'Nuevo Producto',
      descripcion: data.description || '',
      precio: Number(data.price) || 0,
      categoriaNombre: data.category || 'Alimentos Salados',
      estado: data.status || 'DISPONIBLE',
      permiteNotasCocina: data.allowKitchenNotes ?? true,
      opciones: (data.options || []).map((o) => o.trim()).filter(Boolean),
    };
  }

  toPayload(): GuardarProductoPayload {
    return Producto.toPayload(this);
  }

  hasDiscount(): boolean {
    return Boolean(this.discountPercent && this.discountPercent > 0);
  }

  getDiscountedPrice(): number {
    return calculateDiscountedPrice(this.price, this.discountPercent);
  }

  isAvailable(): boolean {
    return this.status === 'DISPONIBLE';
  }
}
