const mxnFormatter = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
});

export function formatMXN(amount: number): string {
  return mxnFormatter.format(amount);
}

export function formatDecimal(amount: number, minDigits = 2, maxDigits = 2): string {
  return amount.toLocaleString('es-MX', {
    minimumFractionDigits: minDigits,
    maximumFractionDigits: maxDigits,
  });
}

export function toLocalDateKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate(),
  ).padStart(2, '0')}`;
}

export function formatTimeShort(date: Date = new Date()): string {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatTime24h(date: Date = new Date()): string {
  return date.toLocaleTimeString('es-MX', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function formatTicketDateTime(date: Date = new Date()): string {
  const fecha = date.toLocaleDateString('es-MX', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  return `${fecha} ${formatTime24h(date)}`;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function normalizeText(value: string): string {
  return (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function formatMesaLabel(tableId: string): string {
  return (tableId || '').replace('M', 'Mesa ');
}

export function formatTableCodeFromNumber(numero?: number): string {
  if (!numero && numero !== 0) return '';
  return `M${numero < 10 ? `0${numero}` : numero}`;
}

export function calculateDiscountedPrice(price: number, discountPercent?: number): number {
  const pct = discountPercent && discountPercent > 0 ? discountPercent : 0;
  if (pct <= 0) return price;
  return Number((price * (1 - pct / 100)).toFixed(2));
}

export function extractOptionExtraPrice(option?: string): number {
  if (!option) return 0;
  const match = option.match(/\+\$(\d+(?:\.\d{1,2})?)/);
  if (!match) return 0;
  const val = parseFloat(match[1]);
  return Number.isFinite(val) && val > 0 ? val : 0;
}

export function hasExplicitOptionPrice(option?: string): boolean {
  return /\+\$(\d+(?:\.\d{1,2})?)/.test(option || '');
}

export function stripOptionExtraPrice(option: string): string {
  return (option || '').replace(/\s*\(\+\$\d+(?:\.\d{1,2})?\)/gi, '').trim();
}

export function formatOptionExtraTag(extraPrice: number): string {
  return Number.isInteger(extraPrice) ? String(extraPrice) : extraPrice.toFixed(2);
}

export function formatOptionWithExtraPrice(
  label: string,
  extraPrice: number,
  includeZero = false,
): string {
  const base = stripOptionExtraPrice(label);
  if (!base) return '';
  const safeExtra =
    Number.isFinite(extraPrice) && extraPrice > 0 ? Number(extraPrice.toFixed(2)) : 0;
  if (safeExtra > 0 || includeZero) {
    return `${base} (+$${formatOptionExtraTag(safeExtra)})`;
  }
  return base;
}
