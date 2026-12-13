import Swal, { SweetAlertIcon } from 'sweetalert2';
import manitaTiteImg from '../img/ManitaTite.jpg';
import manitaDudaImg from '../img/ManitaDuda.jpg';
import manitaPedidoListoImg from '../img/ManitaPedidoListo.jpg';
import manitaNoIngredientesImg from '../img/ManitaNoIngredientes.jpg';
import manitaCancelarMesaImg from '../img/ManitaCancelarMesa.jpg';
import { escapeHtml, formatMesaLabel } from './formatters';

export const cafeAlert = Swal.mixin({
  background: '#FAF8F5',
  color: '#1E110A',
  confirmButtonColor: '#7B3F00',
  cancelButtonColor: '#8C7D73',
  confirmButtonText: 'Aceptar',
  cancelButtonText: 'Cancelar',
});

export function showToast(options: {
  title: string;
  text?: string;
  icon?: SweetAlertIcon;
  timer?: number;
  background?: string;
}): void {
  Swal.fire({
    toast: true,
    position: 'top-end',
    icon: options.icon ?? 'success',
    title: options.title,
    text: options.text,
    showConfirmButton: false,
    timer: options.timer ?? 2400,
    timerProgressBar: Boolean(options.timer && options.timer >= 3000),
    background: options.background ?? '#FAF8F5',
    color: '#1E110A',
  });
}

export function showErrorAlert(title: string, text: string, confirmColor = '#D98A1A'): void {
  Swal.fire({
    icon: 'error',
    title,
    text,
    confirmButtonColor: confirmColor,
  });
}

export function showValidationErrorsAlert(
  title: string,
  detalles: Record<string, string>,
  confirmColor = '#DF7B1B',
): void {
  const listaHtml = Object.entries(detalles)
    .map(([campo, msg]) => `<li><strong>${escapeHtml(campo)}:</strong> ${escapeHtml(msg)}</li>`)
    .join('');

  Swal.fire({
    icon: 'error',
    title,
    html: `<div style="text-align:left;font-size:13px;"><p style="margin-bottom:8px;">Corrige los siguientes campos:</p><ul style="padding-left:18px;margin:0;">${listaHtml}</ul></div>`,
    confirmButtonColor: confirmColor,
  });
}

export function showMascotError(title: string, text: string): void {
  Swal.fire({
    imageUrl: manitaTiteImg,
    imageWidth: 130,
    imageHeight: 130,
    imageAlt: 'Manita triste',
    title,
    text,
    confirmButtonText: 'Intentar de nuevo',
    confirmButtonColor: '#D98A1A',
    background: '#FFFFFF',
    color: '#1E110A',
    customClass: {
      popup: 'rounded-2xl shadow-xl border border-[#EFE6DA]',
      image: 'mx-auto mb-2 object-contain',
      title: 'text-[#1E110A] font-extrabold text-xl',
      confirmButton: 'rounded-xl px-6 py-2.5 font-bold',
    },
  });
}

export async function showLogoutConfirm(): Promise<boolean> {
  const res = await Swal.fire({
    imageUrl: manitaDudaImg,
    imageWidth: 130,
    imageHeight: 130,
    imageAlt: 'Manita con duda',
    title: '¿Cerrar sesión?',
    text: '¿Estás seguro de que deseas salir del sistema?',
    showCancelButton: true,
    confirmButtonText: 'Sí, cerrar sesión',
    cancelButtonText: 'Cancelar',
    confirmButtonColor: '#D32F2F',
    cancelButtonColor: '#786B63',
    reverseButtons: true,
    background: '#FFFFFF',
    color: '#1E110A',
    customClass: {
      popup: 'rounded-2xl shadow-xl border border-[#EFE6DA]',
      image: 'mx-auto mb-2 object-contain',
      title: 'text-[#1E110A] font-extrabold text-xl',
      confirmButton: 'rounded-xl px-5 py-2.5 font-bold',
      cancelButton: 'rounded-xl px-5 py-2.5 font-bold',
    },
  });
  return res.isConfirmed;
}

export async function showCancelTableConfirm(tableId: string): Promise<boolean> {
  const mesaLabel = formatMesaLabel(tableId);
  const res = await Swal.fire({
    imageUrl: manitaCancelarMesaImg,
    imageWidth: 135,
    imageHeight: 135,
    imageAlt: 'Manita cancelar mesa',
    title: `¿Cancelar comanda de ${mesaLabel}?`,
    text: 'Esta acción liberará la mesa, descartará la comanda actual y quitará las alertas activas.',
    showCancelButton: true,
    confirmButtonText: 'Sí, cancelar y liberar mesa',
    cancelButtonText: 'No, conservar',
    confirmButtonColor: '#DC2626',
    cancelButtonColor: '#786B63',
    reverseButtons: true,
    background: '#FFFFFF',
    color: '#1E110A',
    customClass: {
      popup: 'rounded-2xl shadow-xl border border-[#EFE6DA]',
      image: 'mx-auto mb-2 object-contain',
      title: 'text-[#1E110A] font-extrabold text-xl',
      confirmButton: 'rounded-xl px-5 py-2.5 font-bold',
      cancelButton: 'rounded-xl px-5 py-2.5 font-bold',
    },
  });
  return res.isConfirmed;
}

export function showIotButtonToast(tableId: string, message: string): void {
  Swal.fire({
    toast: true,
    position: 'top-end',
    html: `
      <div style="display:flex;align-items:center;gap:10px;text-align:left;">
        <div style="width:36px;height:36px;border-radius:10px;background:#FEE2E2;color:#D32F2F;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>
        </div>
        <div style="min-width:0;">
          <div style="font-size:13px;font-weight:800;color:#991B1B;line-height:1.25;">${escapeHtml(formatMesaLabel(tableId))} presionó el botón</div>
          <div style="font-size:11.5px;color:#374151;margin-top:2px;line-height:1.3;">${escapeHtml(message)}</div>
        </div>
      </div>
    `,
    showConfirmButton: false,
    timer: 4500,
    timerProgressBar: true,
    background: '#FFF5F5',
    color: '#1E110A',
    customClass: {
      popup: 'rounded-2xl shadow-xl border border-[#FECACA] !p-3 !w-auto !max-w-sm',
      htmlContainer: '!m-0 !p-0',
    },
  });
}

export function showKitchenAlertToast(
  tipo: 'cocina' | 'cocina-cancelacion',
  tableId: string,
  message: string,
): void {
  const mesaLabel = formatMesaLabel(tableId);
  if (tipo === 'cocina-cancelacion') {
    const tituloCancel = `Sin ingredientes · ${mesaLabel}`;
    Swal.fire({
      toast: true,
      position: 'top-end',
      html: `
        <div style="display:flex;align-items:center;gap:12px;text-align:left;">
          <img src="${manitaNoIngredientesImg}" alt="Sin ingredientes" style="width:52px;height:52px;object-fit:contain;border-radius:10px;flex-shrink:0;" />
          <div style="min-width:0;">
            <div style="font-size:13px;font-weight:800;color:#92400E;line-height:1.25;">${escapeHtml(tituloCancel)}</div>
            <div style="font-size:11.5px;color:#374151;margin-top:3px;line-height:1.35;">${escapeHtml(message)}</div>
          </div>
        </div>
      `,
      showConfirmButton: false,
      timer: 6500,
      timerProgressBar: true,
      background: '#FFFFFF',
      customClass: {
        popup: 'rounded-2xl shadow-xl border border-[#FDE68A] !p-3 !w-auto !max-w-sm',
        htmlContainer: '!m-0 !p-0',
      },
    });
    return;
  }

  const mesaTitulo = `¡Pedido listo! · ${mesaLabel}`;
  Swal.fire({
    toast: true,
    position: 'top-end',
    html: `
      <div style="display:flex;align-items:center;gap:12px;text-align:left;">
        <img src="${manitaPedidoListoImg}" alt="Pedido listo" style="width:52px;height:52px;object-fit:contain;border-radius:10px;flex-shrink:0;" />
        <div style="min-width:0;">
          <div style="font-size:13px;font-weight:800;color:#065F46;line-height:1.25;">${escapeHtml(mesaTitulo)}</div>
          <div style="font-size:11.5px;color:#374151;margin-top:3px;line-height:1.35;">${escapeHtml(message)}</div>
        </div>
      </div>
    `,
    showConfirmButton: false,
    timer: 6500,
    timerProgressBar: true,
    background: '#FFFFFF',
    customClass: {
      popup: 'rounded-2xl shadow-xl border border-[#A7F3D0] !p-3 !w-auto !max-w-sm',
      htmlContainer: '!m-0 !p-0',
    },
  });
}
