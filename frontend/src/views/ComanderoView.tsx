import React, { useMemo, useState } from 'react';
import Swal from 'sweetalert2';
import { ArrowLeft } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BarAlert, FolioSequencer } from '../models';
import { MenuItem, OrderItem } from '../types';
import { WaiterHeader } from '../components/layout/WaiterHeader';
import { CatalogoProductos } from '../components/comandero/CatalogoProductos';
import { BarraMesasRapida } from '../components/comandero/BarraMesasRapida';
import { PanelComandaActiva } from '../components/comandero/PanelComandaActiva';
import { NotaCocinaModal } from '../components/comandero/NotaCocinaModal';
import {
  esProductoPersonalizable,
  PersonalizarPostreModal,
} from '../components/comandero/PersonalizarPostreModal';
import { extractOptionExtraPrice, normalizeText } from '../utils/formatters';
import manitaComandaImg from '../img/ManitaComanda.jpg';
import manitaCancelarMesaImg from '../img/ManitaCancelarMesa.jpg';

export const ComanderoView: React.FC = () => {
  const {
    tables,
    barAlerts,
    menuItems,
    currentUser,
    activeTableId,
    selectTable,
    setActiveView,
    agregarItemToOrder,
    actualizarItemQuantity,
    actualizarNotaItemOrder,
    eliminarItemFromOrder,
    enviarOrdenACocina,
    mostrarCobroModal,
    liberarMesaDirectamente,
    marcarMesaAtendida,
    marcarItemEntregadoEnMesa,
  } = useApp();

  const [selectedCategory, setSelectedCategory] = useState<string>('TODOS');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [notaItemEditando, setNotaItemEditando] = useState<OrderItem | null>(null);
  const [notaTexto, setNotaTexto] = useState<string>('');
  const [selectedOptionsByProduct, setSelectedOptionsByProduct] = useState<
    Record<string, string>
  >({});
  const [productoPersonalizando, setProductoPersonalizando] = useState<MenuItem | null>(null);

  const activeTable = useMemo(
    () => tables.find((t) => t.id === activeTableId) || tables[0],
    [tables, activeTableId],
  );

  const currentTableId = activeTable?.id || 'M01';
  const numeroMesaFormateado = activeTable
    ? String(activeTable.number).padStart(2, '0')
    : currentTableId.replace('M', '');
  const meseroActual =
    currentUser?.name ||
    activeTable?.currentOrder?.waiterName ||
    activeTable?.waiterName ||
    'Mesero';

  const folioActual = useMemo(() => {
    if (activeTable?.currentOrder?.folio) return activeTable.currentOrder.folio;
    return FolioSequencer.leerUltimoFolioGuardado(tables, 1043) + 1;
  }, [activeTable, tables]);

  const productosDisponibles = useMemo(
    () => menuItems.filter((item) => item.status === 'DISPONIBLE'),
    [menuItems],
  );

  const categories = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of productosDisponibles) {
      const cat = (item.category || 'General').trim();
      const key = normalizeText(cat);
      if (key && !map.has(key)) {
        map.set(key, cat);
      }
    }
    return Array.from(map.entries()).map(([key, label]) => ({ key, label }));
  }, [productosDisponibles]);

  const filteredCatalog = useMemo(() => {
    const q = normalizeText(searchQuery);
    return productosDisponibles.filter((p) => {
      const matchCat =
        selectedCategory === 'TODOS' || normalizeText(p.category) === selectedCategory;
      const matchSearch =
        !q ||
        normalizeText(p.name).includes(q) ||
        normalizeText(p.description).includes(q) ||
        normalizeText(p.category).includes(q);
      return matchCat && matchSearch;
    });
  }, [productosDisponibles, selectedCategory, searchQuery]);

  const orderItems: OrderItem[] = activeTable?.currentOrder?.items || [];
  const itemsPendientes = orderItems.filter((i) => !i.enviadoACocina);
  const itemsEnviados = orderItems.filter((i) => Boolean(i.enviadoACocina) && !i.entregado);
  const itemsEntregados = orderItems.filter((i) => Boolean(i.entregado));
  const tieneProductoEntregado = itemsEnviados.length > 0 || itemsEntregados.length > 0;

  const subtotal = orderItems.reduce((s, i) => s + i.price * i.quantity, 0);
  const totalArticulos = orderItems.reduce((s, i) => s + i.quantity, 0);

  const alertaActivaMesa: BarAlert | undefined = useMemo(() => {
    const alerta = barAlerts.find((a) => a.tableId === currentTableId);
    if (alerta) return alerta;
    if (!activeTable?.hasAlert) return undefined;
    const esCocina = activeTable.alertType === 'Pedido listo en cocina';
    return {
      id: `fallback-${currentTableId}`,
      tableId: currentTableId,
      message: esCocina
        ? `Pedido listo en cocina para llevar a Mesa ${numeroMesaFormateado}`
        : 'Llamado activo en mesa',
      time: '',
      tipo: esCocina ? 'cocina' : 'boton',
    };
  }, [barAlerts, currentTableId, activeTable, numeroMesaFormateado]);

  const mesaConAlerta = Boolean(alertaActivaMesa);

  const handleAddToCart = (product: MenuItem) => {
    if (esProductoPersonalizable(product)) {
      setProductoPersonalizando(product);
      return;
    }
    const chosenOption =
      product.options && product.options.length > 0
        ? selectedOptionsByProduct[product.id] || product.options[0]
        : undefined;
    const extraPrice = extractOptionExtraPrice(chosenOption);
    agregarItemToOrder(currentTableId, product, chosenOption, undefined, extraPrice);
  };

  const handleEnviarACocina = () => {
    const enviados = itemsPendientes.reduce((acc, i) => acc + i.quantity, 0);
    enviarOrdenACocina(currentTableId);
    Swal.fire({
      imageUrl: manitaComandaImg,
      imageWidth: 135,
      imageHeight: 135,
      imageAlt: 'Manita enviando comanda a cocina',
      title: '¡Comanda enviada a Cocina!',
      text: `Se enviaron ${enviados} producto(s) nuevos de Mesa ${numeroMesaFormateado} a cocina.`,
      confirmButtonText: 'Entendido',
      confirmButtonColor: '#7B3F00',
      background: '#FFFFFF',
      color: '#1E110A',
      customClass: {
        popup: 'rounded-2xl shadow-xl border border-[#EFE6DA]',
        image: 'mx-auto mb-2 object-contain',
        title: 'text-[#1E110A] font-extrabold text-xl',
        confirmButton: 'rounded-xl px-6 py-2.5 font-bold',
      },
    });
  };

  const handleCancelarItemEnviado = async (item: OrderItem) => {
    const opcionTxt = item.selectedOption ? ` (${item.selectedOption})` : '';
    const res = await Swal.fire({
      imageUrl: manitaCancelarMesaImg,
      imageWidth: 120,
      imageHeight: 120,
      imageAlt: 'Cancelar producto',
      title: '¿Cancelar producto en cocina?',
      text: `Se cancelará ${item.quantity}× ${item.name}${opcionTxt} de la Mesa ${numeroMesaFormateado} y se retirará de cocina.`,
      showCancelButton: true,
      confirmButtonText: 'Sí, cancelar producto',
      cancelButtonText: 'Volver',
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
    if (res.isConfirmed) {
      eliminarItemFromOrder(currentTableId, item.id);
    }
  };

  const handleCancelarMesa = async () => {
    const res = await Swal.fire({
      imageUrl: manitaCancelarMesaImg,
      imageWidth: 135,
      imageHeight: 135,
      imageAlt: 'Manita cancelar mesa',
      title: `¿Cancelar Mesa ${numeroMesaFormateado}?`,
      text: 'Esta acción liberará la mesa y cancelará su comanda activa.',
      showCancelButton: true,
      confirmButtonText: 'Sí, liberar mesa',
      cancelButtonText: 'Volver',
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
    if (res.isConfirmed) {
      liberarMesaDirectamente(currentTableId);
      setActiveView('mapa-mesas');
    }
  };

  return (
    <div className="min-h-screen bg-[#F5EFEB] text-[#1E110A] flex flex-col justify-between font-sans selection:bg-amber-100">
      <WaiterHeader
        activeTab="comandero"
        centerSlot={
          <button
            type="button"
            onClick={() => setActiveView('mapa-mesas')}
            className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-[#D5C7BA] hover:border-[#DF7B1B] hover:bg-amber-50/50 text-[#1E110A] rounded-xl text-xs font-bold transition-all shadow-2xs"
          >
            <ArrowLeft className="w-4 h-4 text-[#DF7B1B]" />
            <span>Volver a Salón de Mesas</span>
          </button>
        }
      />

      <div className="flex-1 px-6 py-4 max-w-[1600px] w-full mx-auto flex flex-col lg:flex-row gap-6 items-stretch">
        <div className="flex-1 flex flex-col justify-between space-y-4 min-w-0">
          <CatalogoProductos
            totalDisponibles={productosDisponibles.length}
            categories={categories}
            selectedCategory={selectedCategory}
            searchQuery={searchQuery}
            filteredCatalog={filteredCatalog}
            selectedOptionsByProduct={selectedOptionsByProduct}
            onGoBackMesas={() => setActiveView('mapa-mesas')}
            onSelectCategory={setSelectedCategory}
            onSearchChange={setSearchQuery}
            onSelectOption={(productId, option) =>
              setSelectedOptionsByProduct((prev) => ({ ...prev, [productId]: option }))
            }
            onAddProduct={handleAddToCart}
          />

          <BarraMesasRapida
            numeroMesaFormateado={numeroMesaFormateado}
            tables={tables}
            barAlerts={barAlerts}
            currentTableId={currentTableId}
            onSelectTable={selectTable}
            onVerMapaMesas={() => setActiveView('mapa-mesas')}
          />
        </div>

        <PanelComandaActiva
          numeroMesaFormateado={numeroMesaFormateado}
          folioActual={folioActual}
          meseroActual={meseroActual}
          mesaConAlerta={mesaConAlerta}
          alertaActivaMesa={alertaActivaMesa}
          orderItems={orderItems}
          itemsPendientes={itemsPendientes}
          itemsEnviados={itemsEnviados}
          itemsEntregados={itemsEntregados}
          tieneProductoEntregado={tieneProductoEntregado}
          subtotal={subtotal}
          totalArticulos={totalArticulos}
          onMarcarAtendida={() => marcarMesaAtendida(currentTableId)}
          onMarcarItemEntregado={(itemId) => marcarItemEntregadoEnMesa(currentTableId, itemId)}
          onCancelarItemEnviado={handleCancelarItemEnviado}
          onUpdateQuantity={(itemId, delta) =>
            actualizarItemQuantity(currentTableId, itemId, delta)
          }
          onEditNote={(item) => {
            setNotaItemEditando(item);
            setNotaTexto(item.notes || '');
          }}
          onRemoveItem={(itemId) => eliminarItemFromOrder(currentTableId, itemId)}
          onEnviarACocina={handleEnviarACocina}
          onCobrar={() => mostrarCobroModal(currentTableId)}
          onCancelarMesa={handleCancelarMesa}
        />
      </div>

      <NotaCocinaModal
        item={notaItemEditando}
        notaTexto={notaTexto}
        onChangeTexto={setNotaTexto}
        onClose={() => setNotaItemEditando(null)}
        onSave={() => {
          if (!notaItemEditando) return;
          actualizarNotaItemOrder(currentTableId, notaItemEditando.id, notaTexto);
          setNotaItemEditando(null);
        }}
      />

      <PersonalizarPostreModal
        product={productoPersonalizando}
        onClose={() => setProductoPersonalizando(null)}
        onConfirm={(resumenOpciones, extraPrice) => {
          if (!productoPersonalizando) return;
          agregarItemToOrder(
            currentTableId,
            productoPersonalizando,
            resumenOpciones,
            undefined,
            extraPrice,
          );
          setProductoPersonalizando(null);
        }}
      />
    </div>
  );
};
