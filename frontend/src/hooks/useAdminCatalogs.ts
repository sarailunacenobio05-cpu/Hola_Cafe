import { useCallback, useEffect, useRef, useState } from 'react';
import { CashClosingRecord, IoTDevice, MenuItem, TableInfo, User } from '../types';
import { INITIAL_IOT_DEVICES, INITIAL_MENU_ITEMS, INITIAL_USERS } from '../data/mockData';
import { STORAGE_KEYS, SYNC_KEYS } from '../constants';
import { BotonIoT, GuardarMesaPayload, Mesa, Usuario } from '../models';
import {
  authService,
  corteCajaService,
  mesaService,
  productoService,
  storageService,
  usuarioService,
} from '../services';
import {
  showErrorAlert,
  showToast,
  showValidationErrorsAlert,
} from '../utils/alerts';
import { calculateDiscountedPrice, formatTableCodeFromNumber } from '../utils/formatters';

interface UseAdminCatalogsOptions {
  currentUser: User | null;
  setTables: React.Dispatch<React.SetStateAction<TableInfo[]>>;
  setCashClosings: React.Dispatch<React.SetStateAction<CashClosingRecord[]>>;
  encolarCambioSync: (clave: string, valor: unknown) => void;
}

export function useAdminCatalogs({
  currentUser,
  setTables,
  setCashClosings,
  encolarCambioSync,
}: UseAdminCatalogsOptions) {
  const [menuItems, setMenuItems] = useState<MenuItem[]>(INITIAL_MENU_ITEMS);
  const [users, setUsers] = useState<User[]>(INITIAL_USERS);
  const [iotDevices, setIotDevices] = useState<IoTDevice[]>(INITIAL_IOT_DEVICES);
  const currentUserRef = useRef<User | null>(currentUser);
  currentUserRef.current = currentUser;

  useEffect(() => {
    setTables((prev) =>
      prev.map((t) => ({
        ...t,
        device: iotDevices.find((d) => d.tableId === t.id),
      })),
    );
  }, [iotDevices, setTables]);

  const cargarDatosBackend = useCallback(async () => {
    if (currentUserRef.current?.role === 'Cocinero') {
      return;
    }
    try {
      const descuentosGuardados = storageService.getJson<Record<string, number>>(
        STORAGE_KEYS.PRODUCT_DISCOUNTS,
        {},
      );
      const productos = await productoService.listar(descuentosGuardados);
      if (productos.length > 0) {
        setMenuItems(productos);
      }

      if (!authService.getToken()) return;

      const role = currentUserRef.current?.role;
      const esAdmin = role === 'Administrador';
      const esAdminOMesero = role === 'Administrador' || role === 'Mesero';

      if (esAdminOMesero) {
        const tieneEstadoGuardado = Boolean(storageService.getString(STORAGE_KEYS.TABLES_STATE));
        try {
          const rawMesas = await mesaService.listarMesasRaw();
          if (rawMesas.length > 0) {
            setTables((prev) =>
              rawMesas
                .map((dto) => {
                  const tableId = dto.id || formatTableCodeFromNumber(dto.numero);
                  const prevTable = prev.find((t) => t.id === tableId || t.id === dto.id);
                  return Mesa.fromJson(dto, prevTable, tieneEstadoGuardado);
                })
                .sort((a, b) => a.number - b.number),
            );
          }
        } catch { }

        try {
          const botones = await mesaService.listarBotones();
          setIotDevices(botones);
        } catch { }
      }

      if (esAdmin) {
        try {
          const usuarios = await usuarioService.listar();
          setUsers(usuarios);
        } catch { }

        try {
          const cortes = await corteCajaService.listar();
          if (cortes.length > 0) {
            setCashClosings(cortes);
          }
        } catch { }
      }
    } catch (err) {
      console.error('Error sincronizando con backend:', err);
    }
  }, [setCashClosings, setTables]);

  useEffect(() => {
    cargarDatosBackend();
  }, [currentUser?.id, currentUser?.role, cargarDatosBackend]);

  const guardarProducto = async (
    productData: Partial<MenuItem>,
    productoEditando: MenuItem | null,
    onSuccess: () => void,
  ) => {
    try {
      await productoService.guardar(productData, productoEditando?.id);
      await cargarDatosBackend();
      const version = String(Date.now());
      storageService.setString(STORAGE_KEYS.MENU_UPDATED, version);
      encolarCambioSync(SYNC_KEYS.MENU_VERSION, version);
      onSuccess();
    } catch (error) {
      const err = error as { message?: string };
      showErrorAlert(
        'Error',
        err?.message || 'No se pudo guardar el producto en la base de datos',
      );
    }
  };

  const eliminarProducto = async (producto: MenuItem | null, onDone: () => void) => {
    if (producto) {
      try {
        await productoService.eliminar(producto.id);
        setMenuItems((prev) => prev.filter((p) => p.id !== producto.id));
      } catch (error) {
        const err = error as { message?: string };
        showErrorAlert('Error', err?.message || 'No se pudo eliminar el producto');
      }
    }
    onDone();
  };

  const actualizarDescuentoProducto = (productId: string, discountPercent: number) => {
    const pct = Math.max(0, Math.min(90, Math.round(discountPercent)));
    const actuales = storageService.getJson<Record<string, number>>(
      STORAGE_KEYS.PRODUCT_DISCOUNTS,
      {},
    );
    if (pct > 0) {
      actuales[productId] = pct;
    } else {
      delete actuales[productId];
    }
    storageService.setJson(STORAGE_KEYS.PRODUCT_DISCOUNTS, actuales);
    encolarCambioSync(SYNC_KEYS.DESCUENTOS, actuales);

    setMenuItems((prev) => {
      const prod = prev.find((p) => p.id === productId);
      if (prod) {
        setTables((prevTables) =>
          prevTables.map((t) => {
            if (!t.currentOrder) return t;
            const hasProd = t.currentOrder.items.some((i) => i.menuItemId === productId);
            if (!hasProd) return t;
            return {
              ...t,
              currentOrder: {
                ...t.currentOrder,
                items: t.currentOrder.items.map((i) => {
                  if (i.menuItemId !== productId) return i;
                  const orig = i.originalPrice ?? prod.price;
                  const finalUnit = calculateDiscountedPrice(orig, pct);
                  return { ...i, originalPrice: orig, discountPercent: pct, price: finalUnit };
                }),
              },
            };
          }),
        );
      }
      return prev.map((p) => (p.id === productId ? { ...p, discountPercent: pct } : p));
    });
  };

  const guardarUser = async (
    userData: Partial<User> & { password?: string },
    usuarioEditando: User | null,
    onSuccess: () => void,
    onOwnEmailChanged?: () => void,
  ) => {
    try {
      if (usuarioEditando) {
        const payload = Usuario.toActualizacionPayload(userData);
        const actualizado = await usuarioService.actualizar(usuarioEditando.id, payload);
        const esCuentaPropia =
          currentUserRef.current?.id === usuarioEditando.id ||
          currentUserRef.current?.username?.toLowerCase() ===
            usuarioEditando.username.toLowerCase();
        const correoCambio =
          esCuentaPropia &&
          payload.correo.toLowerCase() !== usuarioEditando.username.toLowerCase();

        setUsers((prev) => prev.map((u) => (u.id === usuarioEditando.id ? actualizado : u)));
        onSuccess();

        if (correoCambio) {
          showToast({
            icon: 'info',
            title: 'Correo actualizado',
            text: 'Vuelve a iniciar sesión con tu nuevo correo electrónico.',
            timer: 3500,
          });
          onOwnEmailChanged?.();
          return;
        }

        await cargarDatosBackend();
        showToast({
          icon: 'success',
          title: `Usuario ${actualizado.name} actualizado`,
        });
        return;
      }

      const payload = Usuario.toRegistroPayload(userData);
      await authService.registrarUsuario(payload);
      await cargarDatosBackend();
      onSuccess();
      showToast({
        icon: 'success',
        title: `Usuario ${(userData.name || payload.correo).trim()} creado`,
      });
    } catch (error) {
      const err = error as {
        message?: string;
        errors?: Record<string, string>;
        validaciones?: Record<string, string>;
        response?: { data?: { message?: string; validaciones?: Record<string, string> } };
      };
      const detalles =
        err?.errors || err?.validaciones || err?.response?.data?.validaciones;
      const tituloError = usuarioEditando
        ? 'No se pudo actualizar el usuario'
        : 'No se pudo crear el usuario';
      if (detalles && Object.keys(detalles).length > 0) {
        showValidationErrorsAlert(tituloError, detalles);
      } else {
        showErrorAlert(
          tituloError,
          err?.message || err?.response?.data?.message || 'Error al guardar el usuario.',
          '#DF7B1B',
        );
      }
    }
  };

  const actualizarRolUsuario = async (userId: string, newRole: User['role']) => {
    try {
      const actualizado = await usuarioService.actualizarRol(
        userId,
        Usuario.roleToId(newRole),
      );
      setUsers((prev) => prev.map((u) => (u.id === userId ? actualizado : u)));
      showToast({
        icon: 'success',
        title: `Rol actualizado a ${actualizado.role}`,
        text: actualizado.name,
      });
    } catch (error) {
      const err = error as { message?: string };
      showErrorAlert('Error', err?.message || 'No se pudo actualizar el rol del usuario');
    }
  };

  const eliminarUsuario = async (usuarioBaja: User | null, onDone: () => void) => {
    if (usuarioBaja) {
      try {
        await usuarioService.eliminar(usuarioBaja.id);
        await cargarDatosBackend();
        showToast({
          icon: 'success',
          title: `Cuenta de ${usuarioBaja.name} eliminada`,
        });
      } catch (error) {
        const err = error as { message?: string; response?: { data?: { message?: string } } };
        showErrorAlert(
          'No se pudo eliminar la cuenta',
          err?.message ||
            err?.response?.data?.message ||
            'Ocurrió un error al eliminar el usuario.',
          '#DC2626',
        );
      }
    }
    onDone();
  };

  const reactivarUser = async (userId: string) => {
    try {
      await usuarioService.alternarEstado(userId);
      await cargarDatosBackend();
    } catch (error) {
      const err = error as { message?: string };
      showErrorAlert('Error', err?.message || 'No se pudo reactivar al usuario');
    }
  };

  const guardarBoton = async (
    botonData: Partial<IoTDevice>,
    botonEditando: IoTDevice | null,
    onSuccess: () => void,
  ) => {
    try {
      const payload = BotonIoT.toPayload(botonData, botonEditando, iotDevices);
      await mesaService.guardarBoton(payload, botonEditando?.id);
      await cargarDatosBackend();
      onSuccess();
      showToast({
        icon: 'success',
        title: botonEditando ? 'Dispositivo actualizado' : 'Dispositivo registrado',
        timer: 2200,
      });
    } catch (error) {
      const err = error as { message?: string; response?: { data?: { message?: string } } };
      showErrorAlert(
        'Error',
        err?.message || err?.response?.data?.message || 'No se pudo guardar el dispositivo',
      );
    }
  };

  const eliminarBoton = async (botonId: string) => {
    try {
      await mesaService.eliminarBoton(botonId);
      await cargarDatosBackend();
      showToast({
        icon: 'success',
        title: `Dispositivo ${botonId} eliminado`,
        timer: 2200,
      });
    } catch (error) {
      const err = error as { message?: string; response?: { data?: { message?: string } } };
      showErrorAlert(
        'Error',
        err?.message || err?.response?.data?.message || 'No se pudo eliminar el dispositivo',
      );
    }
  };

  const guardarMesa = async (
    mesaData: GuardarMesaPayload,
    mesaEditando: TableInfo | null,
    onSuccess: () => void,
  ) => {
    try {
      await mesaService.guardarMesa(mesaData, mesaEditando?.id);
      await cargarDatosBackend();
      const version = String(Date.now());
      storageService.setString(STORAGE_KEYS.MENU_UPDATED, version);
      encolarCambioSync(SYNC_KEYS.MENU_VERSION, version);
      onSuccess();
      showToast({
        icon: 'success',
        title: mesaEditando ? 'Mesa actualizada' : 'Mesa agregada',
        timer: 2200,
      });
    } catch (error) {
      const err = error as {
        message?: string;
        errors?: Record<string, string>;
        validaciones?: Record<string, string>;
        response?: { data?: { message?: string; validaciones?: Record<string, string> } };
      };
      const detalles =
        err?.errors || err?.validaciones || err?.response?.data?.validaciones;
      if (detalles && Object.keys(detalles).length > 0) {
        showValidationErrorsAlert('No se pudo guardar la mesa', detalles);
      } else {
        showErrorAlert(
          'No se pudo guardar la mesa',
          err?.message || err?.response?.data?.message || 'Ocurrió un error al guardar la mesa.',
          '#DF7B1B',
        );
      }
    }
  };

  const eliminarMesa = async (mesaId: string) => {
    try {
      await mesaService.eliminarMesa(mesaId);
      setTables((prev) => prev.filter((t) => t.id !== mesaId));
      await cargarDatosBackend();
      const version = String(Date.now());
      storageService.setString(STORAGE_KEYS.MENU_UPDATED, version);
      encolarCambioSync(SYNC_KEYS.MENU_VERSION, version);
      showToast({
        icon: 'success',
        title: `Mesa ${mesaId} eliminada`,
        timer: 2200,
      });
    } catch (error) {
      const err = error as { message?: string; response?: { data?: { message?: string } } };
      showErrorAlert(
        'No se pudo eliminar la mesa',
        err?.message || err?.response?.data?.message || 'No se pudo eliminar la mesa.',
      );
    }
  };

  return {
    menuItems,
    setMenuItems,
    users,
    setUsers,
    iotDevices,
    setIotDevices,
    cargarDatosBackend,
    guardarProducto,
    eliminarProducto,
    actualizarDescuentoProducto,
    guardarUser,
    actualizarRolUsuario,
    eliminarUsuario,
    reactivarUser,
    guardarBoton,
    eliminarBoton,
    guardarMesa,
    eliminarMesa,
  };
}
