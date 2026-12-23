import React, { createContext, useCallback, useContext, useRef } from 'react';
import {
  ActiveView,
  ActivityLogEntry,
  CashClosingRecord,
  CocinaTicket,
  IoTDevice,
  MenuItem,
  TableInfo,
  User,
} from '../types';
import { STORAGE_KEYS } from '../constants';
import {
  AdminNotificacion,
  BarAlert,
  CorteCajaItem,
  FolioSequencer,
  GuardarMesaPayload,
  TicketRegistrado,
  esAlertaParaMesero,
} from '../models';
import { storageService } from '../services';
import { calculateDiscountedPrice } from '../utils/formatters';
import {
  mergeActivityLogs,
  mergeCocinaTicketsMonotonic,
  mergeTablesMonotonic,
  reconcileTablesWithCocinaTickets,
} from '../utils/syncMerge';
import {
  useActivityLog,
  useAdminCatalogs,
  useAuthSession,
  useBillingAndCash,
  useIotAlerts,
  useModalManager,
  useOrdersAndKitchen,
  useRealtimeSync,
} from '../hooks';

export type { AdminNotificacion, BarAlert, CorteCajaItem, TicketRegistrado };
export { esAlertaParaMesero };

interface AppContextType {
  currentUser: User | null;
  activeView: ActiveView;
  activeTableId: string | null;
  tables: TableInfo[];
  menuItems: MenuItem[];
  users: User[];
  iotDevices: IoTDevice[];
  CocinaTickets: CocinaTicket[];
  cashClosings: CashClosingRecord[];
  cortesCaja: CorteCajaItem[];
  ticketsRegistrados: TicketRegistrado[];
  bitacoraEventos: ActivityLogEntry[];
  ventasPendientesCorte: number;
  ticketsPendientesCorte: number;
  barAlerts: BarAlert[];
  adminNotificaciones: AdminNotificacion[];
  mesasAtendidas: Record<string, boolean>;

  isCobroModalOpen: boolean;
  isProductoModalOpen: boolean;
  productoEditando: MenuItem | null;
  isUsuarioModalOpen: boolean;
  usuarioEditando: User | null;
  isBotonModalOpen: boolean;
  botonEditando: IoTDevice | null;
  isMesaModalOpen: boolean;
  mesaEditando: TableInfo | null;
  isConfirmBajaModalOpen: boolean;
  usuarioBaja: User | null;
  isConfirmEliminarModalOpen: boolean;
  productoAEliminar: MenuItem | null;

  login: (correo: string, password: string, remember?: boolean) => Promise<boolean>;
  loginWithGoogle: (credential: string, remember?: boolean) => Promise<boolean>;
  logout: () => void;
  setActiveView: (view: ActiveView) => void;
  selectTable: (tableId: string | null) => void;

  agregarItemToOrder: (
    tableId: string,
    item: MenuItem,
    selectedOption?: string,
    notes?: string,
    extraPrice?: number,
  ) => void;
  actualizarItemQuantity: (tableId: string, itemId: string, delta: number) => void;
  actualizarNotaItemOrder: (tableId: string, itemId: string, notes?: string) => void;
  eliminarItemFromOrder: (tableId: string, itemId: string) => void;
  enviarOrdenACocina: (tableId: string) => void;

  actualizarCocinaTicketStatus: (ticketId: string, newStatus: CocinaTicket['status']) => void;
  marcarItemCocinaListo: (ticketId: string, itemIndex: number) => void;
  marcarItemEntregadoEnMesa: (tableId: string, orderItemId: string) => void;
  alternarItemCocinaCompletado: (ticketId: string, itemIndex: number) => void;
  cancelarProductoDesdeCocina: (ticketId: string, itemIndex: number, motivo?: string) => void;

  mostrarCobroModal: (tableId: string) => void;
  cerrarCobroModal: () => void;
  registrarTicketCobro: (
    tableId: string,
    discount: number,
    tipPercent: number,
    method: 'Terminal Bancaria' | 'Efectivo en Mesa' | 'Transferencia QR / CoDi',
    customTipAmount?: number,
    redondeoAmount?: number,
  ) => TicketRegistrado | null;
  procesarPagoYLiberar: (
    tableId: string,
    discount: number,
    tipPercent: number,
    method: 'Terminal Bancaria' | 'Efectivo en Mesa' | 'Transferencia QR / CoDi',
    customTipAmount?: number,
    redondeoAmount?: number,
  ) => void;
  liberarMesaDirectamente: (tableId: string, motivo?: 'cancelacion' | 'cobro') => void;
  realizarCorteCaja: () => CorteCajaItem | null;

  activarAlertaBarra: (tableId: string, message: string) => void;
  descartarAlertaBarra: (id: string) => void;
  marcarMesaAtendida: (tableId: string) => void;
  agregarAdminNotificacion: (notificacion: Omit<AdminNotificacion, 'id' | 'hora'>) => void;
  descartarAdminNotificacion: (id: string) => void;

  mostrarAddProductModal: () => void;
  mostrarEditProductModal: (product: MenuItem) => void;
  cerrarProductModal: () => void;
  guardarProducto: (product: Partial<MenuItem>) => void;
  mostrarConfirmEliminarModal: (product: MenuItem) => void;
  cerrarConfirmEliminarModal: () => void;
  confirmarBorrarProducto: () => void;
  actualizarDescuentoProducto: (productId: string, discountPercent: number) => void;

  mostrarAddUserModal: () => void;
  mostrarEditUserModal: (user: User) => void;
  cerrarAddUserModal: () => void;
  guardarUser: (userData: Partial<User> & { password?: string }) => Promise<void>;
  actualizarRolUsuario: (userId: string, newRole: User['role']) => Promise<void>;
  mostrarConfirmBajaModal: (user: User) => void;
  cerrarConfirmBajaModal: () => void;
  confirmarBajaUser: () => Promise<void>;
  reactivarUser: (userId: string) => void;

  mostrarAddBotonModal: () => void;
  mostrarEditBotonModal: (boton: IoTDevice) => void;
  cerrarAddBotonModal: () => void;
  guardarBoton: (botonData: Partial<IoTDevice>) => Promise<void>;
  eliminarBoton: (botonId: string) => Promise<void>;

  mostrarAddMesaModal: () => void;
  mostrarEditMesaModal: (mesa: TableInfo) => void;
  cerrarMesaModal: () => void;
  guardarMesa: (mesaData: GuardarMesaPayload) => Promise<void>;
  eliminarMesa: (mesaId: string) => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const encolarCambioSyncRef = useRef<
    (clave: string, valor: unknown, inmediato?: boolean) => void
  >(() => {});
  const encolarCambioSync = useCallback(
    (clave: string, valor: unknown, inmediato = false) =>
      encolarCambioSyncRef.current(clave, valor, inmediato),
    [],
  );

  const setBarAlertsRef = useRef<React.Dispatch<React.SetStateAction<BarAlert[]>>>(() => {});
  const setMesasAtendidasRef = useRef<React.Dispatch<React.SetStateAction<Record<string, boolean>>>>(() => {});
  const setIotDevicesRef = useRef<React.Dispatch<React.SetStateAction<IoTDevice[]>>>(() => {});
  const cerrarCobroModalRef = useRef<() => void>(() => {});
  const billingRef = useRef<ReturnType<typeof useBillingAndCash> | null>(null);

  const onBeforeLogoutBridge = useCallback(() => {
    cerrarCobroModalRef.current();
  }, []);
  const setBarAlertsBridge = useCallback<React.Dispatch<React.SetStateAction<BarAlert[]>>>((v) => {
    setBarAlertsRef.current(v);
  }, []);
  const setMesasAtendidasBridge = useCallback<
    React.Dispatch<React.SetStateAction<Record<string, boolean>>>
  >((v) => {
    setMesasAtendidasRef.current(v);
  }, []);
  const setIotDevicesBridge = useCallback<React.Dispatch<React.SetStateAction<IoTDevice[]>>>((v) => {
    setIotDevicesRef.current(v);
  }, []);
  const setCashClosingsBridge = useCallback<
    React.Dispatch<React.SetStateAction<CashClosingRecord[]>>
  >((v) => {
    billingRef.current?.setCashClosings(v);
  }, []);
  const cerrarCobroModalBridge = useCallback(() => {
    cerrarCobroModalRef.current();
  }, []);

  const auth = useAuthSession({
    onBeforeLogout: onBeforeLogoutBridge,
  });

  const activity = useActivityLog({
    currentUser: auth.currentUser,
    encolarCambioSync,
  });

  const orders = useOrdersAndKitchen({
    currentUser: auth.currentUser,
    encolarCambioSync,
    setBarAlerts: setBarAlertsBridge,
    setMesasAtendidas: setMesasAtendidasBridge,
    registrarEventoBitacora: activity.registrarEventoBitacora,
  });

  const alerts = useIotAlerts({
    currentUser: auth.currentUser,
    tablesRef: orders.tablesRef,
    cocinaTicketsRef: orders.cocinaTicketsRef,
    setTables: orders.setTables,
    setCocinaTickets: orders.setCocinaTickets,
    setIotDevices: setIotDevicesBridge,
    encolarCambioSync,
  });
  setBarAlertsRef.current = alerts.setBarAlerts;
  setMesasAtendidasRef.current = alerts.setMesasAtendidas;

  const catalogs = useAdminCatalogs({
    currentUser: auth.currentUser,
    setTables: orders.setTables,
    setCashClosings: setCashClosingsBridge,
    encolarCambioSync,
  });
  setIotDevicesRef.current = catalogs.setIotDevices;

  const billing = useBillingAndCash({
    currentUser: auth.currentUser,
    tables: orders.tables,
    menuItems: catalogs.menuItems,
    setTables: orders.setTables,
    setBarAlerts: alerts.setBarAlerts,
    setCocinaTickets: orders.setCocinaTickets,
    encolarCambioSync,
    cerrarCobroModal: cerrarCobroModalBridge,
    registrarEventoBitacora: activity.registrarEventoBitacora,
  });
  billingRef.current = billing;

  const modals = useModalManager({
    ticketsRegistrados: billing.ticketsRegistrados,
    setTables: orders.setTables,
    selectTable: orders.selectTable,
  });
  cerrarCobroModalRef.current = modals.cerrarCobroModal;

  const aplicarDescuentosEnMenuYMesas = (descuentos: Record<string, number>) => {
    catalogs.setMenuItems((prevMenu) => {
      const nextMenu = prevMenu.map((p) => ({
        ...p,
        discountPercent: descuentos[p.id] || 0,
      }));
      orders.setTables((prevTables) =>
        prevTables.map((t) => {
          if (!t.currentOrder) return t;
          return {
            ...t,
            currentOrder: {
              ...t.currentOrder,
              items: t.currentOrder.items.map((it) => {
                const prod = nextMenu.find((m) => m.id === it.menuItemId);
                if (!prod) return it;
                const pct = descuentos[prod.id] || 0;
                const orig = it.originalPrice ?? prod.price;
                return {
                  ...it,
                  originalPrice: orig,
                  discountPercent: pct,
                  price: calculateDiscountedPrice(orig, pct),
                };
              }),
            },
          };
        }),
      );
      return nextMenu;
    });
  };

  const sync = useRealtimeSync({
    currentUser: auth.currentUser,
    onRemoteSync: (cambios) => {
      let latestTablesForTickets = orders.tablesRef.current;
      let latestTicketsForTables = orders.cocinaTicketsRef.current;

      if (cambios.tables) {
        const parsed = JSON.parse(cambios.tables);
        if (Array.isArray(parsed)) {
          const mesasDbActivas = alerts.activeDbAlertTablesRef.current;
          const normalizadas = parsed.map((t: TableInfo) => {
            if (mesasDbActivas.has(t.id)) {
              return { ...t, hasAlert: true, alertType: 'Llamada de cliente' as const };
            }
            if (t.hasAlert && t.alertType === 'Llamada de cliente') {
              return { ...t, hasAlert: false, alertType: undefined };
            }
            return t;
          });
          latestTablesForTickets = mergeTablesMonotonic(orders.tablesRef.current, normalizadas);
        }
      }
      if (cambios.cocinaTickets) {
        const parsed = JSON.parse(cambios.cocinaTickets);
        if (Array.isArray(parsed)) {
          latestTicketsForTables = mergeCocinaTicketsMonotonic(
            orders.cocinaTicketsRef.current,
            parsed,
            latestTablesForTickets,
          );
          orders.setCocinaTickets((prev) => {
            const merged = mergeCocinaTicketsMonotonic(prev, parsed, latestTablesForTickets);
            return JSON.stringify(prev) === JSON.stringify(merged) ? prev : merged;
          });
        }
      }
      if (cambios.tables || cambios.cocinaTickets) {
        const reconciledTables = reconcileTablesWithCocinaTickets(
          latestTablesForTickets,
          latestTicketsForTables,
        );
        orders.setTables((prev) => {
          const base = cambios.tables
            ? mergeTablesMonotonic(prev, reconciledTables)
            : prev;
          const next = reconcileTablesWithCocinaTickets(base, latestTicketsForTables);
          return JSON.stringify(prev) === JSON.stringify(next) ? prev : next;
        });
      }
      if (cambios.barAlerts) {
        const parsed = JSON.parse(cambios.barAlerts);
        if (Array.isArray(parsed)) {
          const remotasNoDb = parsed.filter((a: BarAlert) => !a.id.startsWith('db-al-'));
          alerts.setBarAlerts((prev) => {
            const dbActuales = prev.filter((a) => a.id.startsWith('db-al-'));
            const next = [...dbActuales, ...remotasNoDb];
            return JSON.stringify(prev) === JSON.stringify(next) ? prev : next;
          });
        }
      }
      if (cambios.mesasAtendidas) {
        const parsed = JSON.parse(cambios.mesasAtendidas);
        if (parsed && typeof parsed === 'object') {
          alerts.setMesasAtendidas((prev) =>
            JSON.stringify(prev) === cambios.mesasAtendidas ? prev : parsed,
          );
        }
      }
      if (cambios.cortesCaja) {
        const parsed = JSON.parse(cambios.cortesCaja);
        if (Array.isArray(parsed)) {
          billing.setCortesCaja((prev) =>
            JSON.stringify(prev) === cambios.cortesCaja ? prev : parsed,
          );
        }
      }
      if (cambios.ticketsRegistrados) {
        const parsed = JSON.parse(cambios.ticketsRegistrados);
        if (Array.isArray(parsed)) {
          const normalizados = FolioSequencer.normalizarSecuenciaTickets(parsed);
          billing.setTicketsRegistrados((prev) =>
            JSON.stringify(prev) === JSON.stringify(normalizados) ? prev : normalizados,
          );
        }
      }
      if (cambios.bitacoraEventos) {
        const parsed = JSON.parse(cambios.bitacoraEventos);
        if (Array.isArray(parsed)) {
          activity.setBitacoraEventos((prev) => {
            const merged = mergeActivityLogs(prev, parsed);
            return JSON.stringify(prev) === JSON.stringify(merged) ? prev : merged;
          });
        }
      }
      if (cambios.descuentos) {
        const descuentos: Record<string, number> = JSON.parse(cambios.descuentos);
        storageService.setJson(STORAGE_KEYS.PRODUCT_DISCOUNTS, descuentos);
        catalogs.setMenuItems((prev) =>
          prev.map((p) => ({ ...p, discountPercent: descuentos[p.id] || 0 })),
        );
      }
      if (cambios.ultimoFolio) {
        storageService.setString(STORAGE_KEYS.LAST_TICKET_FOLIO, cambios.ultimoFolio);
      }
      if (cambios.menuVersion) {
        catalogs.cargarDatosBackend();
      }
    },
    onStorageSync: (e) => {
      if (e.key === STORAGE_KEYS.COCINA_TICKETS && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) {
            const mergedTickets = mergeCocinaTicketsMonotonic(
              orders.cocinaTicketsRef.current,
              parsed,
              orders.tablesRef.current,
            );
            orders.setCocinaTickets((prev) => {
              const merged = mergeCocinaTicketsMonotonic(prev, parsed, orders.tablesRef.current);
              return JSON.stringify(prev) === JSON.stringify(merged) ? prev : merged;
            });
            orders.setTables((prev) => {
              const reconciled = reconcileTablesWithCocinaTickets(prev, mergedTickets);
              return JSON.stringify(prev) === JSON.stringify(reconciled) ? prev : reconciled;
            });
          }
        } catch { }
      }
      if (e.key === STORAGE_KEYS.TABLES_STATE && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) {
            orders.setTables((prev) => {
              const merged = mergeTablesMonotonic(prev, parsed);
              return JSON.stringify(prev) === JSON.stringify(merged) ? prev : merged;
            });
          }
        } catch { }
      }
      if (e.key === STORAGE_KEYS.PRODUCT_DISCOUNTS) {
        try {
          const descuentos: Record<string, number> = JSON.parse(e.newValue || '{}');
          aplicarDescuentosEnMenuYMesas(descuentos);
        } catch { }
      }
      if (e.key === STORAGE_KEYS.BAR_ALERTS && e.newValue) {
        try {
          const parsed: BarAlert[] = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) {
            const remotasNoDb = parsed.filter((a) => !a.id.startsWith('db-al-'));
            alerts.setBarAlerts((prev) => {
              const dbActuales = prev.filter((a) => a.id.startsWith('db-al-'));
              return [...dbActuales, ...remotasNoDb];
            });
          }
        } catch { }
      }
      if (e.key === STORAGE_KEYS.CORTES_CAJA && e.newValue) {
        try {
          const parsed: CorteCajaItem[] = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) billing.setCortesCaja(parsed);
        } catch { }
      }
      if (e.key === STORAGE_KEYS.TICKETS_REGISTRADOS && e.newValue) {
        try {
          const parsed: TicketRegistrado[] = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) billing.setTicketsRegistrados(parsed);
        } catch { }
      }
      if (e.key === STORAGE_KEYS.BITACORA_EVENTOS && e.newValue) {
        try {
          const parsed: ActivityLogEntry[] = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) {
            activity.setBitacoraEventos((prev) => mergeActivityLogs(prev, parsed));
          }
        } catch { }
      }
      if (e.key === STORAGE_KEYS.MENU_UPDATED) {
        catalogs.cargarDatosBackend();
      }
    },
  });
  encolarCambioSyncRef.current = sync.encolarCambioSync;

  return (
    <AppContext.Provider
      value={{
        currentUser: auth.currentUser,
        activeView: auth.activeView,
        activeTableId: orders.activeTableId,
        tables: orders.tables,
        menuItems: catalogs.menuItems,
        users: catalogs.users,
        iotDevices: catalogs.iotDevices,
        CocinaTickets: orders.CocinaTickets,
        cashClosings: billing.cashClosings,
        cortesCaja: billing.cortesCaja,
        ticketsRegistrados: billing.ticketsRegistrados,
        bitacoraEventos: activity.bitacoraEventos,
        ventasPendientesCorte: billing.ventasPendientesCorte,
        ticketsPendientesCorte: billing.ticketsPendientesCorte,
        barAlerts: alerts.barAlerts,
        adminNotificaciones: billing.adminNotificaciones,
        mesasAtendidas: alerts.mesasAtendidas,
        isCobroModalOpen: modals.isCobroModalOpen,
        isProductoModalOpen: modals.isProductoModalOpen,
        productoEditando: modals.productoEditando,
        isUsuarioModalOpen: modals.isUsuarioModalOpen,
        usuarioEditando: modals.usuarioEditando,
        isBotonModalOpen: modals.isBotonModalOpen,
        botonEditando: modals.botonEditando,
        isMesaModalOpen: modals.isMesaModalOpen,
        mesaEditando: modals.mesaEditando,
        isConfirmBajaModalOpen: modals.isConfirmBajaModalOpen,
        usuarioBaja: modals.usuarioBaja,
        isConfirmEliminarModalOpen: modals.isConfirmEliminarModalOpen,
        productoAEliminar: modals.productoAEliminar,
        login: auth.login,
        loginWithGoogle: auth.loginWithGoogle,
        logout: auth.logout,
        setActiveView: auth.setActiveView,
        selectTable: orders.selectTable,
        agregarItemToOrder: orders.agregarItemToOrder,
        actualizarItemQuantity: orders.actualizarItemQuantity,
        actualizarNotaItemOrder: orders.actualizarNotaItemOrder,
        eliminarItemFromOrder: orders.eliminarItemFromOrder,
        enviarOrdenACocina: orders.enviarOrdenACocina,
        actualizarCocinaTicketStatus: orders.actualizarCocinaTicketStatus,
        marcarItemCocinaListo: orders.marcarItemCocinaListo,
        marcarItemEntregadoEnMesa: orders.marcarItemEntregadoEnMesa,
        alternarItemCocinaCompletado: orders.alternarItemCocinaCompletado,
        cancelarProductoDesdeCocina: orders.cancelarProductoDesdeCocina,
        mostrarCobroModal: modals.mostrarCobroModal,
        cerrarCobroModal: modals.cerrarCobroModal,
        registrarTicketCobro: billing.registrarTicketCobro,
        procesarPagoYLiberar: billing.procesarPagoYLiberar,
        liberarMesaDirectamente: orders.liberarMesaDirectamente,
        realizarCorteCaja: billing.realizarCorteCaja,
        activarAlertaBarra: alerts.activarAlertaBarra,
        descartarAlertaBarra: alerts.descartarAlertaBarra,
        marcarMesaAtendida: alerts.marcarMesaAtendida,
        agregarAdminNotificacion: billing.agregarAdminNotificacion,
        descartarAdminNotificacion: billing.descartarAdminNotificacion,
        mostrarAddProductModal: modals.mostrarAddProductModal,
        mostrarEditProductModal: modals.mostrarEditProductModal,
        cerrarProductModal: modals.cerrarProductModal,
        guardarProducto: (productData) =>
          catalogs.guardarProducto(productData, modals.productoEditando, modals.cerrarProductModal),
        mostrarConfirmEliminarModal: modals.mostrarConfirmEliminarModal,
        cerrarConfirmEliminarModal: modals.cerrarConfirmEliminarModal,
        confirmarBorrarProducto: () =>
          catalogs.eliminarProducto(modals.productoAEliminar, modals.cerrarConfirmEliminarModal),
        actualizarDescuentoProducto: catalogs.actualizarDescuentoProducto,
        mostrarAddUserModal: modals.mostrarAddUserModal,
        mostrarEditUserModal: modals.mostrarEditUserModal,
        cerrarAddUserModal: modals.cerrarAddUserModal,
        guardarUser: (userData) =>
          catalogs.guardarUser(
            userData,
            modals.usuarioEditando,
            modals.cerrarAddUserModal,
            auth.logout,
          ),
        actualizarRolUsuario: catalogs.actualizarRolUsuario,
        mostrarConfirmBajaModal: modals.mostrarConfirmBajaModal,
        cerrarConfirmBajaModal: modals.cerrarConfirmBajaModal,
        confirmarBajaUser: () =>
          catalogs.eliminarUsuario(modals.usuarioBaja, modals.cerrarConfirmBajaModal),
        reactivarUser: catalogs.reactivarUser,
        mostrarAddBotonModal: modals.mostrarAddBotonModal,
        mostrarEditBotonModal: modals.mostrarEditBotonModal,
        cerrarAddBotonModal: modals.cerrarAddBotonModal,
        guardarBoton: (botonData) =>
          catalogs.guardarBoton(botonData, modals.botonEditando, modals.cerrarAddBotonModal),
        eliminarBoton: catalogs.eliminarBoton,
        mostrarAddMesaModal: modals.mostrarAddMesaModal,
        mostrarEditMesaModal: modals.mostrarEditMesaModal,
        cerrarMesaModal: modals.cerrarMesaModal,
        guardarMesa: (mesaData) =>
          catalogs.guardarMesa(mesaData, modals.mesaEditando, modals.cerrarMesaModal),
        eliminarMesa: catalogs.eliminarMesa,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp debe usarse dentro de un AppProvider');
  }
  return context;
};
