import React, { useEffect, useMemo, useState } from 'react';
import Swal from 'sweetalert2';
import { ArrowLeft, CheckCircle2, CreditCard, Printer, Receipt, User } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Orden } from '../../models';
import { notificacionService, impresionService, ticketPrintService } from '../../services';
import { type ReceiptPrinterStage } from '../ui/ReceiptPrinter';
import { WhatsAppIcon } from '../ui/BrandIcons';
import { WaiterHeader } from '../layout/WaiterHeader';
import { ComandaResumenCard, type CobroItemLine } from '../cobro/ComandaResumenCard';
import { DesgloseCobroCard, type CobroTotalesCents } from '../cobro/DesgloseCobroCard';
import { METODOS_COBRO, MetodoPagoPanel, type MetodoId } from '../cobro/MetodoPagoPanel';
import { WhatsAppEnvioForm } from '../cobro/WhatsAppEnvioForm';
import manitaTicketImg from '../../img/ManitaTicket.jpg';
import { formatMXN, formatTime24h } from '../../utils/formatters';
import { showToast } from '../../utils/alerts';

const PROCESSING_MS = 1400;
const PRINTING_MS = 2000;
const MESES_TICKET = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];

const formatFechaTicket = () => {
  const now = new Date();
  const dia = now.getDate().toString().padStart(2, '0');
  const mes = MESES_TICKET[now.getMonth()];
  const anio = now.getFullYear();
  return `${dia} ${mes} ${anio} · ${formatTime24h(now)}`;
};

const COMANDA_DEFAULT = {
  mesa: '04',
  ticket: 1039,
  mesero: 'Carlos R.',
  items: [
    { id: 1, cantidad: 2, nombre: 'Cappuccino Artesanal', precioCents: 6500, precioOriginalCents: 6500, descuentoProductoPct: 0, modificadores: ['Leche deslactosada', 'Taza caliente'], categoria: 'Cafetería' },
    { id: 2, cantidad: 1, nombre: 'Croissant Almendras', precioCents: 5800, precioOriginalCents: 5800, descuentoProductoPct: 0, modificadores: ['Tibio'], categoria: 'Panadería artesanal' },
    { id: 3, cantidad: 1, nombre: 'Tostada de Aguacate', precioCents: 11000, precioOriginalCents: 11000, descuentoProductoPct: 0, modificadores: ['Huevo término medio'], categoria: 'Cocina Salada' },
  ] as CobroItemLine[],
};

const fmtCents = (cents: number) => formatMXN(cents / 100);

export const CobroRapidoModal: React.FC = () => {
  const {
    isCobroModalOpen,
    cerrarCobroModal,
    registrarTicketCobro,
    liberarMesaDirectamente,
    activeTableId,
    tables,
    menuItems,
    currentUser,
  } = useApp();

  const [propinaPct, setPropinaPct] = useState(0);
  const [esPropinaPersonalizada, setEsPropinaPersonalizada] = useState(false);
  const [propinaPersonalizadaMonto, setPropinaPersonalizadaMonto] = useState('');
  const [redondear, setRedondear] = useState(false);
  const [descuentoPct, setDescuentoPct] = useState(0);
  const [menuDescuentoAbierto, setMenuDescuentoAbierto] = useState(false);
  const [metodo, setMetodo] = useState<MetodoId>('terminal');
  const [pagado, setPagado] = useState(false);
  const [pagoActivo, setPagoActivo] = useState(false);
  const [ticketRegistrado, setTicketRegistrado] = useState(false);
  const [printerStage, setPrinterStage] = useState<ReceiptPrinterStage>('processing');
  const [printRun, setPrintRun] = useState(0);
  const [fechaPago, setFechaPago] = useState('');
  const [mostrarWhatsApp, setMostrarWhatsApp] = useState(false);
  const [telefonoWhatsApp, setTelefonoWhatsApp] = useState('');
  const [enviandoWhatsApp, setEnviandoWhatsApp] = useState(false);

  const bloqueado = pagoActivo || pagado;
  const metodoActual = METODOS_COBRO.find((m) => m.id === metodo) ?? METODOS_COBRO[0];

  useEffect(() => {
    if (!pagoActivo) return;
    setPrinterStage('processing');
    const toPrinting = setTimeout(() => setPrinterStage('printing'), PROCESSING_MS);
    const toComplete = setTimeout(() => {
      setPrinterStage('complete');
      setPagado(true);
    }, PROCESSING_MS + PRINTING_MS);

    return () => {
      clearTimeout(toPrinting);
      clearTimeout(toComplete);
    };
  }, [pagoActivo, printRun]);

  useEffect(() => {
    if (!isCobroModalOpen) {
      setPagoActivo(false);
      setPagado(false);
      setTicketRegistrado(false);
      setPrinterStage('processing');
      setMostrarWhatsApp(false);
      setTelefonoWhatsApp('');
      setPropinaPct(0);
      setEsPropinaPersonalizada(false);
      setPropinaPersonalizadaMonto('');
      setRedondear(false);
    }
  }, [isCobroModalOpen]);

  const activeTable = tables.find((t) => t.id === activeTableId);

  const comandaItems: CobroItemLine[] =
    activeTable?.currentOrder && activeTable.currentOrder.items.length > 0
      ? activeTable.currentOrder.items.map((it, idx) => {
          const menuMatch = menuItems.find((m) => m.id === it.menuItemId);
          const descuentoProductoPct = menuMatch?.discountPercent ?? it.discountPercent ?? 0;
          const unitOriginal = it.originalPrice ?? menuMatch?.price ?? it.price;
          const unitFinal =
            descuentoProductoPct > 0
              ? Number((unitOriginal * (1 - descuentoProductoPct / 100)).toFixed(2))
              : unitOriginal;
          return {
            id: idx + 1,
            cantidad: it.quantity,
            nombre: it.name,
            precioCents: Math.round(unitFinal * 100),
            precioOriginalCents: Math.round(unitOriginal * 100),
            descuentoProductoPct,
            modificadores: [it.selectedOption, it.notes].filter(Boolean) as string[],
            categoria: menuMatch?.category || 'Menú ¡Hola, Café!',
          };
        })
      : COMANDA_DEFAULT.items;

  const comanda = {
    mesa: activeTable ? activeTable.number.toString().padStart(2, '0') : COMANDA_DEFAULT.mesa,
    ticket: activeTable?.currentOrder?.folio || COMANDA_DEFAULT.ticket,
    mesero:
      currentUser?.name ||
      activeTable?.currentOrder?.waiterName ||
      activeTable?.waiterName ||
      COMANDA_DEFAULT.mesero,
    items: comandaItems,
  };

  const totales: CobroTotalesCents = useMemo(() => {
    if (activeTable?.currentOrder && activeTable.currentOrder.items.length > 0) {
      const b = Orden.fromJson(activeTable.currentOrder).calculateBreakdown({
        discountPercent: descuentoPct,
        tipPercent: propinaPct,
        customTipAmount: esPropinaPersonalizada
          ? parseFloat(propinaPersonalizadaMonto) || 0
          : undefined,
        roundUp: redondear,
        menuItems,
      });
      return {
        subtotalOriginal: b.subtotalOriginalCents,
        ahorroProductos: b.ahorroProductosCents,
        subtotal: b.subtotalCents,
        descuento: b.descuentoCents,
        base: b.baseCents,
        propina: b.propinaCents,
        redondeoPotencial: b.redondeoPotencialCents,
        redondeo: b.redondeoCents,
        total: b.totalCents,
      };
    }

    const subtotalOriginal = comanda.items.reduce(
      (s, it) => s + it.cantidad * it.precioOriginalCents,
      0,
    );
    const subtotal = comanda.items.reduce((s, it) => s + it.cantidad * it.precioCents, 0);
    const ahorroProductos = Math.max(0, subtotalOriginal - subtotal);
    const descuento = Math.round((subtotal * descuentoPct) / 100);
    const base = subtotal - descuento;
    const propina = esPropinaPersonalizada
      ? Math.round((parseFloat(propinaPersonalizadaMonto) || 0) * 100)
      : Math.round((base * propinaPct) / 100);
    const totalSinRedondeo = base + propina;
    const centavosSobrantes = totalSinRedondeo % 100;
    const redondeoPotencial = centavosSobrantes > 0 ? 100 - centavosSobrantes : 0;
    const redondeo = redondear ? redondeoPotencial : 0;
    return {
      subtotalOriginal,
      ahorroProductos,
      subtotal,
      descuento,
      base,
      propina,
      redondeoPotencial,
      redondeo,
      total: totalSinRedondeo + redondeo,
    };
  }, [
    activeTable,
    comanda.items,
    descuentoPct,
    propinaPct,
    esPropinaPersonalizada,
    propinaPersonalizadaMonto,
    redondear,
    menuItems,
  ]);

  const etiquetaPropina = esPropinaPersonalizada
    ? 'Propina (Personalizada)'
    : `Propina (${propinaPct}%)`;
  const lineas = comanda.items.length;
  const articulos = comanda.items.reduce((s, it) => s + it.cantidad, 0);

  const handleCerrar = () => {
    setPagoActivo(false);
    setPagado(false);
    setPrinterStage('processing');
    setMostrarWhatsApp(false);
    setTelefonoWhatsApp('');
    cerrarCobroModal();
  };

  const liberarMesaYCerrar = () => {
    if (activeTableId) {
      liberarMesaDirectamente(activeTableId);
    }
    handleCerrar();
  };

  const handleProcesarPago = async () => {
    const confirm = await Swal.fire({
      imageUrl: manitaTicketImg,
      imageWidth: 135,
      imageHeight: 135,
      imageAlt: 'Manita generando ticket',
      title: '¿Estás seguro de generar el ticket?',
      text: 'Una vez generado el ticket no podrás regresar a modificar la comanda ni agregar más productos. Solo podrás imprimirlo o enviarlo por WhatsApp, y al hacerlo la mesa se liberará automáticamente.',
      showCancelButton: true,
      confirmButtonText: 'Sí, generar ticket',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#7B3F00',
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
    if (!confirm.isConfirmed) return;

    setMenuDescuentoAbierto(false);
    setFechaPago(formatFechaTicket());
    if (
      !ticketRegistrado &&
      activeTableId &&
      activeTable?.currentOrder &&
      activeTable.currentOrder.items.length > 0
    ) {
      registrarTicketCobro(
        activeTableId,
        descuentoPct,
        propinaPct,
        metodoActual.titulo as
          | 'Terminal Bancaria'
          | 'Efectivo en Mesa'
          | 'Transferencia QR / CoDi',
        totales.propina / 100,
        totales.redondeo / 100,
      );
      setTicketRegistrado(true);
    }
    setPagoActivo(true);
    setPrintRun((n) => n + 1);
  };

  const handleImprimirFisico = async () => {
    const fecha = fechaPago || formatFechaTicket();
    const ticketData = {
      folio: comanda.ticket,
      mesa: comanda.mesa,
      mesero: comanda.mesero,
      metodoTitulo: metodoActual.titulo,
      fecha,
      items: comanda.items,
      subtotalOriginalCents: totales.subtotalOriginal,
      ahorroProductosCents: totales.ahorroProductos,
      subtotalCents: totales.subtotal,
      descuentoPct,
      descuentoCents: totales.descuento,
      etiquetaPropina,
      propinaCents: totales.propina,
      redondeoCents: totales.redondeo,
      totalCents: totales.total,
    };

    const imprimirLocal = () => {
      ticketPrintService.printThermalTicket(ticketData, () => {
        liberarMesaYCerrar();
        showToast({
          icon: 'success',
          title: `Ticket impreso · Mesa ${comanda.mesa} liberada`,
          timer: 2600,
          background: '#ECFDF5',
        });
      });
    };

    // Si este dispositivo ES la estación de impresión (HIGOLE F6), imprime directo aquí
    if (impresionService.isPrintStationEnabled()) {
      imprimirLocal();
      return;
    }

    // Desde celulares (iOS/Android) u otros dispositivos, envía a la cola remota de la estación de caja
    try {
      await impresionService.encolarThermal(ticketData, comanda.mesero);
      liberarMesaYCerrar();
      showToast({
        icon: 'success',
        title: `Ticket #${comanda.ticket} enviado a impresora de caja`,
        text: `Mesa ${comanda.mesa} liberada`,
        timer: 2800,
        background: '#ECFDF5',
      });
    } catch {
      imprimirLocal();
    }
  };

  const handleEnviarWhatsApp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const fecha = fechaPago || formatFechaTicket();
    const lineasItems = comanda.items
      .map((it) =>
        it.descuentoProductoPct > 0
          ? `• ${it.cantidad}x ${it.nombre} (-${it.descuentoProductoPct}%) — ${fmtCents(it.cantidad * it.precioCents)} (Antes ${fmtCents(it.cantidad * it.precioOriginalCents)})`
          : `• ${it.cantidad}x ${it.nombre} — ${fmtCents(it.cantidad * it.precioCents)}`,
      )
      .join('\n');

    const mensajeTexto = [
      '*¡Hola, Café!* ☕',
      'Calle Reforma #15, Barrio San Lucas, Cuilápam de Guerrero.',
      '_Ticket de compra_',
      '──────────────────',
      `*Folio:* #${comanda.ticket}`,
      `*Mesa:* ${comanda.mesa}`,
      `*Mesero:* ${comanda.mesero}`,
      `*Fecha:* ${fecha}`,
      '──────────────────',
      lineasItems,
      '──────────────────',
      ...(totales.ahorroProductos > 0
        ? [
            `Subtotal carta: ${fmtCents(totales.subtotalOriginal)}`,
            `Desc. en productos: -${fmtCents(totales.ahorroProductos)}`,
          ]
        : []),
      `Subtotal: ${fmtCents(totales.subtotal)}`,
      ...(descuentoPct > 0 ? [`Descuento (${descuentoPct}%): -${fmtCents(totales.descuento)}`] : []),
      ...(totales.propina > 0 ? [`${etiquetaPropina}: ${fmtCents(totales.propina)}`] : []),
      ...(totales.redondeo > 0 ? [`Redondeo: +${fmtCents(totales.redondeo)}`] : []),
      `*Total pagado: ${fmtCents(totales.total)} MXN*`,
      `*Pagado con:* ${metodoActual.titulo}`,
      '──────────────────',
      '¡Gracias por tu visita!',
    ].join('\n');

    const soloDigitos = telefonoWhatsApp.replace(/\D/g, '');
    const abrirWaMe = () => {
      window.open(
        notificacionService.buildWhatsAppWebUrl(soloDigitos, mensajeTexto),
        '_blank',
        'noopener,noreferrer',
      );
    };

    if (soloDigitos.length < 10) {
      Swal.fire({
        icon: 'warning',
        title: 'Número requerido',
        text: 'Ingresa un número de WhatsApp de 10 dígitos para enviarlo directamente desde el servidor.',
        confirmButtonColor: '#16A34A',
      });
      return;
    }

    const resumenUnaLinea = comanda.items.map((it) => `${it.cantidad}x ${it.nombre}`).join(', ');
    const itemsPdf = comanda.items.map((it) => {
      const partesDetalle: string[] = [];
      if (it.descuentoProductoPct > 0) {
        partesDetalle.push(
          `Desc. -${it.descuentoProductoPct}% (Antes ${fmtCents(it.cantidad * it.precioOriginalCents)})`,
        );
      }
      if (it.modificadores.length > 0) {
        partesDetalle.push(it.modificadores.join(' · '));
      }
      return {
        cantidad: it.cantidad,
        nombre: it.descuentoProductoPct > 0 ? `${it.nombre} (-${it.descuentoProductoPct}%)` : it.nombre,
        importe: fmtCents(it.cantidad * it.precioCents),
        detalle: partesDetalle.join(' · '),
      };
    });

    setEnviandoWhatsApp(true);
    try {
      const data = await notificacionService.enviarTicketWhatsApp({
        telefono: soloDigitos,
        mensaje: mensajeTexto,
        enviarPdf: true,
        folio: `#${comanda.ticket}`,
        mesa: `Mesa ${comanda.mesa}`,
        mesero: comanda.mesero,
        metodoPago: metodoActual.titulo,
        fecha,
        subtotal: fmtCents(totales.subtotal),
        descuentoPct,
        descuento: fmtCents(totales.descuento),
        propinaPct: esPropinaPersonalizada ? 1 : propinaPct,
        propina: totales.propina > 0 ? fmtCents(totales.propina) : null,
        total: `${fmtCents(totales.total)} MXN`,
        resumen: resumenUnaLinea,
        items: itemsPdf,
      });

      if (data?.enviado) {
        showToast({
          icon: 'success',
          title:
            data?.modo === 'pdf'
              ? `Ticket PDF enviado · Mesa ${comanda.mesa} liberada`
              : `Ticket enviado · Mesa ${comanda.mesa} liberada`,
          timer: 3200,
          background: '#ECFDF5',
        });
        setMostrarWhatsApp(false);
        setTelefonoWhatsApp('');
        liberarMesaYCerrar();
      } else {
        const res = await Swal.fire({
          icon: 'info',
          title: 'Meta WhatsApp sin configurar',
          text:
            data?.mensaje ||
            'Agrega meta.whatsapp.token y meta.whatsapp.phone-number-id en application.properties para enviar sin abrir WhatsApp.',
          showCancelButton: true,
          confirmButtonText: 'Abrir WhatsApp Web',
          cancelButtonText: 'Cerrar',
          confirmButtonColor: '#16A34A',
        });
        if (res.isConfirmed) {
          abrirWaMe();
          liberarMesaYCerrar();
        }
      }
    } catch (error) {
      const err = error as { message?: string };
      const res = await Swal.fire({
        icon: 'error',
        title: 'No se pudo enviar por WhatsApp',
        text: err?.message || 'Error al enviar el mensaje desde el backend.',
        showCancelButton: true,
        confirmButtonText: 'Usar WhatsApp Web',
        cancelButtonText: 'Cerrar',
        confirmButtonColor: '#16A34A',
      });
      if (res.isConfirmed) {
        abrirWaMe();
        liberarMesaYCerrar();
      }
    } finally {
      setEnviandoWhatsApp(false);
    }
  };

  if (!isCobroModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#F5EFEB] text-[#1E110A] flex flex-col font-sans overflow-y-auto animate-in fade-in duration-150">
      <WaiterHeader activeTab="cobro" hideCenterNav sticky />

      <div className="px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3 max-w-[1600px] w-full mx-auto">
        <div className="flex items-center gap-3">
          {!bloqueado && (
            <button
              onClick={handleCerrar}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#D5C7BA] hover:border-[#DF7B1B] hover:text-[#DF7B1B] text-xs font-bold text-[#1E110A] transition-all shadow-2xs"
              title="Volver al mapa de mesas"
            >
              <ArrowLeft className="w-4 h-4 text-[#DF7B1B]" />
              <span>Mesas</span>
            </button>
          )}

          <span className="bg-[#7B3F00] text-white text-sm font-black px-3 py-1 rounded-lg">
            Mesa {comanda.mesa}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="flex items-center gap-1.5 bg-white border border-[#E5DCD3] px-3 py-1.5 rounded-xl">
            <Receipt className="w-3.5 h-3.5 text-[#DF7B1B]" />
            <span>Ticket #{comanda.ticket}</span>
          </span>
          <span className="flex items-center gap-1.5 bg-white border border-[#E5DCD3] px-3 py-1.5 rounded-xl">
            <User className="w-3.5 h-3.5 text-[#8B4513]" />
            <span>
              Mesero: <strong>{comanda.mesero}</strong>
            </span>
          </span>
        </div>
      </div>

      <main className="flex-1 px-6 pb-8 max-w-[1600px] w-full mx-auto grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-6 items-start">
        <div className="space-y-5">
          <ComandaResumenCard
            items={comanda.items}
            lineas={lineas}
            articulos={articulos}
            descuentoPct={descuentoPct}
            menuDescuentoAbierto={menuDescuentoAbierto}
            bloqueado={bloqueado}
            onToggleMenuDescuento={() => setMenuDescuentoAbierto((v) => !v)}
            onSelectDescuento={(pct) => {
              setDescuentoPct(pct);
              setMenuDescuentoAbierto(false);
            }}
          />

          <DesgloseCobroCard
            totales={totales}
            descuentoPct={descuentoPct}
            propinaPct={propinaPct}
            etiquetaPropina={etiquetaPropina}
            esPropinaPersonalizada={esPropinaPersonalizada}
            propinaPersonalizadaMonto={propinaPersonalizadaMonto}
            redondear={redondear}
            bloqueado={bloqueado}
            onSelectPropinaPct={(pct) => {
              setEsPropinaPersonalizada(false);
              setPropinaPct(pct);
            }}
            onEnablePropinaPersonalizada={() => setEsPropinaPersonalizada(true)}
            onChangePropinaPersonalizada={setPropinaPersonalizadaMonto}
            onToggleRedondeo={() => setRedondear((v) => !v)}
          />
        </div>

        <div className="space-y-5 lg:sticky lg:top-24">
          <MetodoPagoPanel
            pagoActivo={pagoActivo}
            bloqueado={bloqueado}
            metodo={metodo}
            metodoTitulo={metodoActual.titulo}
            printerStage={printerStage}
            mesa={comanda.mesa}
            ticket={comanda.ticket}
            mesero={comanda.mesero}
            fechaPago={fechaPago}
            items={comanda.items}
            totales={totales}
            descuentoPct={descuentoPct}
            etiquetaPropina={etiquetaPropina}
            onSelectMetodo={setMetodo}
          />

          <section className="space-y-3">
            <button
              onClick={handleProcesarPago}
              disabled={bloqueado}
              className={`w-full py-4 rounded-2xl font-black text-base shadow-md transition-all flex items-center justify-center gap-2 active:scale-[0.98] ${
                pagado
                  ? 'bg-[#059669] text-white cursor-default'
                  : pagoActivo
                    ? 'bg-[#8B4513] text-white cursor-wait opacity-90'
                    : 'bg-[#7B3F00] hover:bg-[#683500] text-white'
              }`}
            >
              {pagado ? <CheckCircle2 className="w-5 h-5" /> : <CreditCard className="w-5 h-5" />}
              <span>
                {pagado
                  ? 'Ticket generado ✓'
                  : pagoActivo
                    ? printerStage === 'processing'
                      ? 'Generando ticket...'
                      : 'Imprimiendo ticket...'
                    : `Generar ticket (${fmtCents(totales.total)} MXN)`}
              </span>
            </button>

            {pagoActivo && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={handleImprimirFisico}
                    disabled={printerStage !== 'complete'}
                    className="py-2.5 px-3 bg-white border border-[#D5C7BA] hover:bg-stone-50 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Printer className="w-4 h-4 text-[#8C7D73]" />
                    Imprimir físico
                  </button>
                  <button
                    type="button"
                    onClick={() => setMostrarWhatsApp((v) => !v)}
                    disabled={printerStage !== 'complete'}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed border ${
                      mostrarWhatsApp
                        ? 'bg-[#16A34A] border-[#16A34A] text-white'
                        : 'bg-[#ECFDF5] border-[#86EFAC] text-[#15803D] hover:bg-[#DCFCE7]'
                    }`}
                  >
                    <WhatsAppIcon className="w-4 h-4" />
                    Enviar por WhatsApp
                  </button>
                </div>

                {mostrarWhatsApp && printerStage === 'complete' && (
                  <WhatsAppEnvioForm
                    telefono={telefonoWhatsApp}
                    enviando={enviandoWhatsApp}
                    onChangeTelefono={setTelefonoWhatsApp}
                    onSubmit={handleEnviarWhatsApp}
                  />
                )}

                <p className="text-[11px] text-center text-[#786B63] font-medium pt-0.5">
                  Al imprimir el ticket físico o enviarlo por WhatsApp, la Mesa {comanda.mesa} se
                  liberará automáticamente.
                </p>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
};
