import { useEffect, useMemo, useState } from 'react';
import Swal from 'sweetalert2';
import { Bell, LogOut, Printer } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { KdsDish, KdsFilter, KdsOrder, TicketCocina } from '../models';
import { impresionService, PRINT_STATION_EVENT } from '../services';
import { showToast } from '../utils/alerts';
import { UsuarioPerfilNavbar } from '../components/UsuarioPerfilNavbar';
import { KdsOrderCard } from '../components/cocina/KdsOrderCard';
import logoImg from '../img/logo.png';
import manitaPedidoListoImg from '../img/ManitaPedidoListo.jpg';
import manitaNoIngredientesImg from '../img/ManitaNoIngredientes.jpg';
import { escapeHtml } from '../utils/formatters';

export const CocinaKDSView = () => {
  const {
    logout,
    CocinaTickets,
    actualizarCocinaTicketStatus,
    marcarItemCocinaListo,
    cancelarProductoDesdeCocina,
  } = useApp();
  const [filter, setFilter] = useState<KdsFilter>('all');
  const [estacionImpresionActiva, setEstacionImpresionActiva] = useState<boolean>(() =>
    impresionService.isPrintStationEnabled(),
  );

  useEffect(() => {
    const onToggle = (e: Event) => {
      const custom = e as CustomEvent<boolean>;
      setEstacionImpresionActiva(Boolean(custom.detail));
    };
    window.addEventListener(PRINT_STATION_EVENT, onToggle);
    return () => window.removeEventListener(PRINT_STATION_EVENT, onToggle);
  }, []);

  const handleToggleEstacionImpresion = () => {
    const next = !estacionImpresionActiva;
    setEstacionImpresionActiva(next);
    impresionService.setPrintStationEnabled(next);
    showToast({
      icon: next ? 'success' : 'info',
      title: next ? 'Estación de impresión activada' : 'Estación de impresión desactivada',
      text: next
        ? 'Este equipo imprimirá automáticamente los tickets enviados desde otros dispositivos.'
        : 'Este equipo dejó de recibir impresiones remotas.',
      timer: 2600,
    });
  };

  const orders = useMemo(
    () =>
      CocinaTickets.filter((ticket) => ticket.status !== 'Entregadas').map((ticket) =>
        TicketCocina.fromJson(ticket).toKdsOrder(),
      ),
    [CocinaTickets],
  );

  const counts = useMemo(
    () => ({
      all: orders.length,
      new: orders.filter((order) => order.status === 'new').length,
      preparing: orders.filter((order) => order.status === 'preparing').length,
      ready: orders.filter((order) => order.status === 'ready').length,
    }),
    [orders],
  );

  const visibleOrders = orders.filter((order) => {
    if (filter === 'all') return true;
    return order.status === filter;
  });

  const advanceOrder = (order: KdsOrder) => {
    if (order.status === 'new') {
      actualizarCocinaTicketStatus(order.id, 'En preparación');
    } else if (order.status === 'preparing') {
      actualizarCocinaTicketStatus(order.id, 'Listas');
      Swal.fire({
        toast: true,
        position: 'top-end',
        html: `
          <div style="display:flex;align-items:center;gap:12px;text-align:left;">
            <img src="${manitaPedidoListoImg}" alt="Pedido listo" style="width:50px;height:50px;object-fit:contain;border-radius:10px;flex-shrink:0;" />
            <div style="min-width:0;">
              <div style="font-size:13px;font-weight:800;color:#065F46;line-height:1.25;">¡Pedido listo! · ${escapeHtml(order.table)}</div>
              <div style="font-size:11.5px;color:#374151;margin-top:3px;line-height:1.35;">Se notificó a ${escapeHtml(order.waiter)} para pasar a recogerlo.</div>
            </div>
          </div>
        `,
        showConfirmButton: false,
        timer: 3200,
        timerProgressBar: true,
        background: '#FFFFFF',
        customClass: {
          popup: 'rounded-2xl shadow-xl border border-[#A7F3D0] !p-3 !w-auto !max-w-sm',
          htmlContainer: '!m-0 !p-0',
        },
      });
    }
  };

  const handleMarkDishReady = (order: KdsOrder, dish: KdsDish) => {
    marcarItemCocinaListo(order.id, dish.index);
    Swal.fire({
      toast: true,
      position: 'top-end',
      html: `
        <div style="display:flex;align-items:center;gap:12px;text-align:left;">
          <img src="${manitaPedidoListoImg}" alt="Producto listo" style="width:46px;height:46px;object-fit:contain;border-radius:10px;flex-shrink:0;" />
          <div style="min-width:0;">
            <div style="font-size:13px;font-weight:800;color:#065F46;line-height:1.25;">${dish.quantity}× ${escapeHtml(dish.name)} listo · ${escapeHtml(order.table)}</div>
            <div style="font-size:11.5px;color:#374151;margin-top:3px;line-height:1.35;">Se notificó a ${escapeHtml(order.waiter)} para recogerlo.</div>
          </div>
        </div>
      `,
      showConfirmButton: false,
      timer: 2800,
      timerProgressBar: true,
      background: '#FFFFFF',
      customClass: {
        popup: 'rounded-2xl shadow-xl border border-[#A7F3D0] !p-3 !w-auto !max-w-sm',
        htmlContainer: '!m-0 !p-0',
      },
    });
  };

  const handleCancelDish = async (order: KdsOrder, dish: KdsDish) => {
    const result = await Swal.fire({
      imageUrl: manitaNoIngredientesImg,
      imageWidth: 135,
      imageHeight: 135,
      imageAlt: 'Manita sin ingredientes',
      title: 'Quitar producto del pedido',
      html: `<p style="font-size:13px;color:#5C4E45;">Se eliminará <strong>${dish.quantity}× ${escapeHtml(dish.name)}</strong> de la comanda de <strong>${escapeHtml(order.table)}</strong> y se notificará al mesero para que avise al comensal.</p>`,
      input: 'text',
      inputLabel: 'Motivo (opcional)',
      inputValue: 'Falta de ingredientes',
      inputPlaceholder: 'Ej. Falta de ingredientes, producto agotado...',
      showCancelButton: true,
      confirmButtonText: 'Eliminar y avisar al mesero',
      cancelButtonText: 'Cancelar',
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

    if (result.isConfirmed) {
      cancelarProductoDesdeCocina(order.id, dish.index, result.value);
      Swal.fire({
        toast: true,
        position: 'top-end',
        html: `
          <div style="display:flex;align-items:center;gap:12px;text-align:left;">
            <img src="${manitaNoIngredientesImg}" alt="Sin ingredientes" style="width:48px;height:48px;object-fit:contain;border-radius:10px;flex-shrink:0;" />
            <div style="min-width:0;">
              <div style="font-size:13px;font-weight:800;color:#92400E;line-height:1.25;">Producto retirado · ${escapeHtml(order.table)}</div>
              <div style="font-size:11.5px;color:#5C4E45;margin-top:2px;line-height:1.35;">Se notificó a ${escapeHtml(order.waiter)} para avisar al comensal.</div>
            </div>
          </div>
        `,
        showConfirmButton: false,
        timer: 3200,
        timerProgressBar: true,
        background: '#FFFFFF',
        customClass: {
          popup: 'rounded-2xl shadow-xl border border-[#FDE68A] !p-3 !w-auto !max-w-sm',
          htmlContainer: '!m-0 !p-0',
        },
      });
    }
  };

  const tabs: { id: KdsFilter; label: string; count: number }[] = [
    { id: 'all', label: 'Todas', count: counts.all },
    { id: 'new', label: 'Nuevas', count: counts.new },
    { id: 'preparing', label: 'En preparación', count: counts.preparing },
    { id: 'ready', label: 'Listas', count: counts.ready },
  ];

  return (
    <div className="kds-shell">
      <header className="kds-topbar">
        <div className="kds-brand">
          <div className="kds-brand-logo">
            <img src={logoImg} alt="Logotipo de ¡Hola, Café!" />
          </div>
          <div className="kds-brand-info">
            <strong>¡Hola, Café!</strong>
            <span>COCINA</span>
          </div>
        </div>

        <nav className="kds-breadcrumb" aria-label="Migas de pan">
          <strong>Cocina</strong>
        </nav>

        <div className="kds-user-tools">
          <button
            type="button"
            onClick={handleToggleEstacionImpresion}
            title={
              estacionImpresionActiva
                ? 'Estación de impresión activa (clic para desactivar)'
                : 'Activar este equipo como estación de impresión'
            }
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-colors border ${
              estacionImpresionActiva
                ? 'bg-emerald-600/90 hover:bg-emerald-600 text-white border-emerald-400/60'
                : 'bg-white/10 hover:bg-white/20 text-white/90 border-white/20'
            }`}
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{estacionImpresionActiva ? 'Impresora activa' : 'Activar impresora'}</span>
          </button>
          <button
            className="kds-notifications"
            type="button"
            aria-label={`${counts.new} pedidos nuevos`}
            onClick={() => setFilter('new')}
          >
            <Bell className="w-4 h-4 text-white" />
            <span>{counts.new}</span>
          </button>
          <UsuarioPerfilNavbar variante="oscura" />
        </div>
      </header>

      <main className="kds-main-content">
        <section className="kds-page-heading">
          <div>
            <h1>Cocina</h1>
            <p>Pedidos de cada mesa en tiempo real, con las especificaciones de cada platillo.</p>
          </div>
          <div className="kds-indicators">
            <div>
              <span>Activas</span>
              <strong>{counts.all}</strong>
            </div>
            <div>
              <span>Nuevas</span>
              <strong className="amber">{counts.new}</strong>
            </div>
            <div>
              <span>En preparación</span>
              <strong className="amber">{counts.preparing}</strong>
            </div>
          </div>
        </section>

        <div className="kds-filters" role="tablist" aria-label="Filtrar comandas">
          {tabs.map((tab) => (
            <button
              aria-selected={filter === tab.id}
              className={filter === tab.id ? 'active' : ''}
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              role="tab"
              type="button"
            >
              {tab.label} ({tab.count})
            </button>
          ))}
        </div>

        <section className="kds-orders-grid" aria-live="polite">
          {visibleOrders.map((order) => (
            <KdsOrderCard
              key={order.id}
              order={order}
              onAdvance={advanceOrder}
              onMarkDishReady={handleMarkDishReady}
              onCancelDish={handleCancelDish}
            />
          ))}
          {visibleOrders.length === 0 && (
            <p className="kds-empty-state">No hay comandas en este estado.</p>
          )}
        </section>
      </main>

      <footer className="kds-session-footer">
        <button type="button" onClick={() => logout()}>
          <LogOut className="w-5 h-5" />
          <span>Cerrar Sesión</span>
        </button>
      </footer>
    </div>
  );
};
