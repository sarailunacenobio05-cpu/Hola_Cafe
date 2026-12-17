import logoImg from '../img/logo.png';
import { CorteCajaItem } from '../models';
import { escapeHtml, formatDecimal, formatMXN } from '../utils/formatters';

export interface PrintableThermalTicketItem {
  cantidad: number;
  nombre: string;
  precioCents: number;
  precioOriginalCents: number;
  descuentoProductoPct: number;
}

export interface PrintableThermalTicketData {
  folio: number | string;
  mesa: string;
  mesero: string;
  metodoTitulo: string;
  fecha: string;
  items: PrintableThermalTicketItem[];
  subtotalOriginalCents: number;
  ahorroProductosCents: number;
  subtotalCents: number;
  descuentoPct: number;
  descuentoCents: number;
  etiquetaPropina: string;
  propinaCents: number;
  redondeoCents: number;
  totalCents: number;
}

export interface PrintableRevisionTicketData {
  folio: string;
  estado: string;
  fechaCorta: string;
  hora: string;
  mesa: string;
  mesero: string;
  pago: string;
  subtotal?: number;
  descuento?: number;
  propina?: number;
  redondeo?: number;
  total: number;
  montoCorte?: number;
  lineas: { cantidad: number; nombre: string; precioUnitario: number }[];
}

export class TicketPrintService {
  private formatMesaNumero(raw: string): string {
    const limpio = String(raw || '').trim().replace(/^mesa\s*/i, '').replace(/^m(?=\d)/i, '');
    return limpio || '—';
  }

  private printHtmlInHiddenIframe(
    html: string,
    onAfterTrigger?: () => void,
    onError?: () => void,
    delayMs = 120,
    cleanupTimeoutMs = 60000,
  ): void {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.setAttribute('aria-hidden', 'true');
    document.body.appendChild(iframe);

    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    const win = iframe.contentWindow;
    if (!doc || !win) {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      onError?.();
      return;
    }

    doc.open();
    doc.write(html);
    doc.close();

    const cleanup = () => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    };

    let printed = false;
    const triggerPrint = () => {
      if (printed) return;
      printed = true;
      win.onafterprint = cleanup;
      win.focus();
      win.print();
      onAfterTrigger?.();
      setTimeout(cleanup, cleanupTimeoutMs);
    };

    const imgs = Array.from(doc.images || []);
    if (imgs.length > 0) {
      let remaining = imgs.length;
      const done = () => {
        remaining -= 1;
        if (remaining <= 0) setTimeout(triggerPrint, 60);
      };
      imgs.forEach((img) => {
        if (img.complete) {
          done();
        } else {
          img.onload = done;
          img.onerror = done;
        }
      });
      setTimeout(triggerPrint, Math.max(delayMs, 450));
    } else {
      setTimeout(triggerPrint, delayMs);
    }
  }

  printThermalTicket(data: PrintableThermalTicketData, onComplete?: () => void): void {
    const fmtCents = (cents: number) => formatMXN(cents / 100);
    const logoAbsoluteUrl = new URL(logoImg, window.location.origin).href;
    const mesaNumero = this.formatMesaNumero(data.mesa);

    const itemsRows = data.items
      .map(
        (it) => `
          <tr>
            <td class="desc">
              ${it.cantidad}x ${escapeHtml(it.nombre)}${it.descuentoProductoPct > 0 ? ` <strong>(-${it.descuentoProductoPct}%)</strong>` : ''}
              ${it.descuentoProductoPct > 0 ? `<div class="sub">Antes ${escapeHtml(fmtCents(it.cantidad * it.precioOriginalCents))}</div>` : ''}
            </td>
            <td class="amt">${escapeHtml(fmtCents(it.cantidad * it.precioCents))}</td>
          </tr>`,
      )
      .join('');

    const ahorroProductosRow =
      data.ahorroProductosCents > 0
        ? `<tr class="muted"><td>Desc. en productos</td><td class="amt">-${escapeHtml(fmtCents(data.ahorroProductosCents))}</td></tr>`
        : '';

    const descuentoRow =
      data.descuentoPct > 0
        ? `<tr class="muted"><td>Descuento (${data.descuentoPct}%)</td><td class="amt">-${escapeHtml(fmtCents(data.descuentoCents))}</td></tr>`
        : '';

    const propinaRow =
      data.propinaCents > 0
        ? `<tr class="muted"><td>${escapeHtml(data.etiquetaPropina)}</td><td class="amt">${escapeHtml(fmtCents(data.propinaCents))}</td></tr>`
        : '';

    const redondeoRow =
      data.redondeoCents > 0
        ? `<tr class="muted"><td>Redondeo</td><td class="amt">+${escapeHtml(fmtCents(data.redondeoCents))}</td></tr>`
        : '';

    const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Ticket #${escapeHtml(String(data.folio))} - ¡Hola, Café!</title>
  <style>
    @page { size: 80mm auto; margin: 4mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    html, body {
      margin: 0; padding: 0; background: #fff; color: #000;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Courier New", monospace;
      font-size: 12px; font-weight: 600; line-height: 1.45;
      -webkit-font-smoothing: none;
    }
    .ticket { width: 72mm; margin: 0 auto; padding: 6px 2px; color: #000; }
    .center { text-align: center; }
    .logo-thermal {
      width: 110px; height: 110px; object-fit: contain;
      margin: 0 auto 10px; display: block;
      filter: grayscale(100%) contrast(380%) brightness(82%);
    }
    .brand { font-size: 16px; font-weight: 800; letter-spacing: 0.1em; margin: 0; color: #000; }
    .sub { font-size: 11.5px; font-weight: 600; color: #000; margin: 3px 0 0; }
    .mesa-banner { font-size: 14px; font-weight: 900; letter-spacing: 0.08em; margin: 8px 0 2px; padding: 4px 8px; border: 1.5px solid #000; display: inline-block; color: #000; }
    hr { border: 0; border-top: 1.5px dashed #000; margin: 10px 0; }
    table { width: 100%; border-collapse: collapse; color: #000; }
    td { padding: 2.5px 0; vertical-align: top; color: #000; }
    .desc { padding-right: 8px; }
    .amt { text-align: right; white-space: nowrap; font-weight: 700; }
    .muted { color: #000; font-weight: 600; }
    .total td { font-weight: 800; font-size: 14px; padding-top: 6px; color: #000; }
    .meta { font-size: 11.5px; font-weight: 600; color: #000; }
    .code { margin-top: 14px; font-size: 11.5px; font-weight: 700; letter-spacing: 0.22em; color: #000; }
  </style>
</head>
<body>
  <div class="ticket">
    <div class="center">
      <img src="${logoAbsoluteUrl}" alt="¡Hola, Café!" class="logo-thermal" />
      <p class="brand">¡HOLA, CAFÉ!</p>
      <p class="sub">Calle Reforma #15, Barrio San Lucas, Cuilápam de Guerrero.</p>
      <p class="sub">Gracias por tu visita</p>
      <p class="mesa-banner">MESA ${escapeHtml(mesaNumero)}</p>
    </div>
    <hr />
    <table><tbody>${itemsRows}</tbody></table>
    <hr />
    <table>
      <tbody>
        ${data.ahorroProductosCents > 0 ? `<tr class="muted"><td>Subtotal carta</td><td class="amt">${escapeHtml(fmtCents(data.subtotalOriginalCents))}</td></tr>` : ''}
        ${ahorroProductosRow}
        <tr class="muted"><td>Subtotal</td><td class="amt">${escapeHtml(fmtCents(data.subtotalCents))}</td></tr>
        ${descuentoRow}
        ${propinaRow}
        ${redondeoRow}
        <tr class="total"><td>Total pagado</td><td class="amt">${escapeHtml(fmtCents(data.totalCents))}</td></tr>
      </tbody>
    </table>
    <hr />
    <table class="meta">
      <tbody>
        <tr><td>Folio</td><td class="amt">#${escapeHtml(String(data.folio))}</td></tr>
        <tr><td>Mesa</td><td class="amt">Mesa ${escapeHtml(mesaNumero)}</td></tr>
        <tr><td>Atendió</td><td class="amt">${escapeHtml(data.mesero)}</td></tr>
        <tr><td>Pagado con</td><td class="amt">${escapeHtml(data.metodoTitulo)}</td></tr>
        <tr><td>Fecha</td><td class="amt">${escapeHtml(data.fecha)}</td></tr>
      </tbody>
    </table>
    <div class="center">
      <p class="code">HC ${escapeHtml(String(data.folio))}</p>
      <p class="sub">Este ticket no es un comprobante fiscal.</p>
    </div>
  </div>
</body>
</html>`;

    this.printHtmlInHiddenIframe(html, onComplete, onComplete, 120, 60000);
  }

  printRevisionTicket(t: PrintableRevisionTicketData): void {
    const logoAbsoluteUrl = new URL(logoImg, window.location.origin).href;
    const folioLimpio = String(t.folio).replace(/^#/, '');
    const mesaNumero = this.formatMesaNumero(t.mesa);

    const subtotal =
      typeof t.subtotal === 'number'
        ? t.subtotal
        : t.lineas.reduce((s, l) => s + l.cantidad * l.precioUnitario, 0);
    const descuento = Number(t.descuento || 0);
    const propina = Number(t.propina || 0);
    const montoCorte =
      typeof t.montoCorte === 'number'
        ? t.montoCorte
        : Number(Math.max(0, t.total - propina).toFixed(2));
    const redondeo =
      typeof t.redondeo === 'number'
        ? t.redondeo
        : Number(Math.max(0, montoCorte - Math.max(0, subtotal - descuento)).toFixed(2));

    const filas = t.lineas
      .map(
        (l) =>
          `<tr><td class="desc">${l.cantidad}x ${escapeHtml(l.nombre)}</td><td class="amt">${escapeHtml(formatMXN(l.cantidad * l.precioUnitario))}</td></tr>`,
      )
      .join('');

    const descuentoRow =
      descuento > 0
        ? `<tr class="muted"><td>Descuento</td><td class="amt">-${escapeHtml(formatMXN(descuento))}</td></tr>`
        : '';
    const redondeoRow =
      redondeo > 0
        ? `<tr class="muted"><td>Redondeo</td><td class="amt">+${escapeHtml(formatMXN(redondeo))}</td></tr>`
        : '';
    const propinaRow =
      propina > 0
        ? `<tr class="muted"><td>Propina (no corte)</td><td class="amt">${escapeHtml(formatMXN(propina))}</td></tr>`
        : '';

    const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Ticket #${escapeHtml(folioLimpio)} - ¡Hola, Café!</title>
  <style>
    @page { size: 80mm auto; margin: 4mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    html, body {
      margin: 0; padding: 0; background: #fff; color: #000;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Courier New", monospace;
      font-size: 12px; font-weight: 600; line-height: 1.45;
      -webkit-font-smoothing: none;
    }
    .ticket { width: 72mm; margin: 0 auto; padding: 6px 2px; color: #000; }
    .center { text-align: center; }
    .logo-thermal {
      width: 110px; height: 110px; object-fit: contain;
      margin: 0 auto 10px; display: block;
      filter: grayscale(100%) contrast(380%) brightness(82%);
    }
    .brand { font-size: 16px; font-weight: 800; letter-spacing: 0.1em; margin: 0; color: #000; }
    .sub { font-size: 11.5px; font-weight: 600; color: #000; margin: 3px 0 0; }
    .mesa-banner { font-size: 14px; font-weight: 900; letter-spacing: 0.08em; margin: 8px 0 2px; padding: 4px 8px; border: 1.5px solid #000; display: inline-block; color: #000; }
    hr { border: 0; border-top: 1.5px dashed #000; margin: 10px 0; }
    table { width: 100%; border-collapse: collapse; color: #000; }
    td { padding: 2.5px 0; vertical-align: top; color: #000; }
    .desc { padding-right: 8px; }
    .amt { text-align: right; white-space: nowrap; font-weight: 700; }
    .muted { color: #000; font-weight: 600; }
    .total td { font-weight: 800; font-size: 14px; padding-top: 6px; color: #000; }
    .meta { font-size: 11.5px; font-weight: 600; color: #000; }
    .code { margin-top: 14px; font-size: 11.5px; font-weight: 700; letter-spacing: 0.22em; color: #000; }
  </style>
</head>
<body>
  <div class="ticket">
    <div class="center">
      <img src="${logoAbsoluteUrl}" alt="¡Hola, Café!" class="logo-thermal" />
      <p class="brand">¡HOLA, CAFÉ!</p>
      <p class="sub">Calle Reforma #15, Barrio San Lucas, Cuilápam de Guerrero.</p>
      <p class="sub">Copia de revisión (${escapeHtml(t.estado)})</p>
      <p class="mesa-banner">MESA ${escapeHtml(mesaNumero)}</p>
    </div>
    <hr />
    <table><tbody>${filas}</tbody></table>
    <hr />
    <table>
      <tbody>
        <tr class="muted"><td>Subtotal</td><td class="amt">${escapeHtml(formatMXN(subtotal))}</td></tr>
        ${descuentoRow}
        ${redondeoRow}
        <tr class="total"><td>Total corte</td><td class="amt">${escapeHtml(formatMXN(montoCorte))}</td></tr>
        ${propinaRow}
        ${propina > 0 ? `<tr class="muted"><td>Total pagado</td><td class="amt">${escapeHtml(formatMXN(t.total))}</td></tr>` : ''}
      </tbody>
    </table>
    <hr />
    <table class="meta">
      <tbody>
        <tr><td>Folio</td><td class="amt">#${escapeHtml(folioLimpio)}</td></tr>
        <tr><td>Mesa</td><td class="amt">Mesa ${escapeHtml(mesaNumero)}</td></tr>
        <tr><td>Atendió</td><td class="amt">${escapeHtml(t.mesero)}</td></tr>
        <tr><td>Pagado con</td><td class="amt">${escapeHtml(t.pago)}</td></tr>
        <tr><td>Fecha</td><td class="amt">${escapeHtml(t.fechaCorta)} · ${escapeHtml(t.hora)}</td></tr>
      </tbody>
    </table>
    <div class="center">
      <p class="code">HC ${escapeHtml(folioLimpio)}</p>
      <p class="sub">Copia de revisión de corte · No es comprobante fiscal.</p>
    </div>
  </div>
</body>
</html>`;

    this.printHtmlInHiddenIframe(html, undefined, undefined, 150, 60000);
  }

  printCashClosingReport(corte: CorteCajaItem, onError?: () => void): void {
    const logoAbsoluteUrl = new URL(logoImg, window.location.origin).href;
    const fechaImpresion = new Date().toLocaleString('es-MX', {
      dateStyle: 'short',
      timeStyle: 'short',
    });

    const html = `<!DOCTYPE html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <title>Corte de Caja ${escapeHtml(corte.id)} - ¡Hola, Café!</title>
    <style>
      @page { size: auto; margin: 12mm; }
      * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #000; font-weight: 600; margin: 0; padding: 16px; background: #ffffff; -webkit-font-smoothing: none; }
      .ticket { max-width: 360px; margin: 0 auto; border: 1.5px solid #000; border-radius: 12px; padding: 20px; color: #000; }
      .logo-thermal { width: 112px; height: 112px; object-fit: contain; margin: 0 auto 10px; display: block; filter: grayscale(100%) contrast(380%) brightness(82%); }
      .header { text-align: center; padding-bottom: 12px; border-bottom: 1.5px dashed #000; }
      .header h1 { margin: 0; font-size: 20px; font-weight: 900; color: #000; }
      .header p { margin: 2px 0; font-size: 11.5px; font-weight: 600; color: #000; }
      .badge { display: inline-block; margin-top: 8px; padding: 3px 10px; border-radius: 999px; background: #fff; border: 1.5px solid #000; color: #000; font-size: 11px; font-weight: 800; letter-spacing: 0.04em; text-transform: uppercase; }
      .section { padding: 12px 0; border-bottom: 1.5px dashed #000; font-size: 12px; color: #000; }
      .row { display: flex; justify-content: space-between; gap: 12px; margin: 5px 0; }
      .label { color: #000; font-weight: 600; }
      .value { font-weight: 700; text-align: right; color: #000; }
      .total-row { display: flex; justify-content: space-between; align-items: baseline; margin-top: 10px; padding-top: 8px; border-top: 1.5px solid #000; font-size: 16px; font-weight: 900; color: #000; }
      .total-amount { color: #000; font-size: 18px; font-weight: 900; }
      .signatures { margin-top: 28px; display: flex; justify-content: space-between; gap: 16px; font-size: 11px; font-weight: 600; color: #000; }
      .sig-box { flex: 1; text-align: center; }
      .sig-line { border-top: 1.5px solid #000; margin-bottom: 4px; }
      .footer { margin-top: 16px; text-align: center; font-size: 11px; font-weight: 600; color: #000; }
    </style>
  </head>
  <body>
    <div class="ticket">
      <div class="header">
        <img src="${logoAbsoluteUrl}" alt="¡Hola, Café!" class="logo-thermal" />
        <h1>¡Hola, Café!</h1>
        <p>Calle Reforma #15, Barrio San Lucas, Cuilápam de Guerrero.</p>
        <p>RFC: XAXX010101000</p>
        <div class="badge">Comprobante de Corte de Caja</div>
      </div>
      <div class="section">
        <div class="row"><span class="label">Folio de corte:</span><span class="value">${escapeHtml(corte.id)}</span></div>
        <div class="row"><span class="label">Fecha y hora:</span><span class="value">${escapeHtml(corte.fecha)}</span></div>
        <div class="row"><span class="label">Encargado del corte:</span><span class="value">${escapeHtml(corte.mesero)}</span></div>
        ${corte.tickets !== undefined ? `<div class="row"><span class="label">Tickets incluidos:</span><span class="value">${corte.tickets}</span></div>` : ''}
        <div class="row"><span class="label">Impreso el:</span><span class="value">${escapeHtml(fechaImpresion)}</span></div>
      </div>
      <div class="section">
        <div class="total-row" style="margin-top:0;padding-top:0;border-top:none;">
          <span>TOTAL CORTE</span>
          <span class="total-amount">$${formatDecimal(corte.total)}</span>
        </div>
      </div>
      <div class="signatures" style="justify-content:center;">
        <div class="sig-box" style="max-width:210px;">
          <div class="sig-line"></div>
          <span style="font-weight:700;color:#000;">${escapeHtml(corte.mesero)}</span>
          <div style="font-size:10.5px;font-weight:600;color:#000;margin-top:2px;">Encargado del corte</div>
        </div>
      </div>
      <div class="footer">Documento interno de control de caja · ¡Hola, Café!</div>
    </div>
  </body>
</html>`;

    this.printHtmlInHiddenIframe(html, undefined, onError, 150, 60000);
  }
}

export const ticketPrintService = new TicketPrintService();
