import { useState } from 'react';
import { IoTDevice, MenuItem, TableInfo, User } from '../types';
import { FolioSequencer, TicketRegistrado } from '../models';

interface UseModalManagerOptions {
  ticketsRegistrados: TicketRegistrado[];
  setTables: React.Dispatch<React.SetStateAction<TableInfo[]>>;
  selectTable: (tableId: string | null) => void;
}

export function useModalManager({
  ticketsRegistrados,
  setTables,
  selectTable,
}: UseModalManagerOptions) {
  const [isCobroModalOpen, setIsCobroModalOpen] = useState(false);
  const [isProductoModalOpen, setIsProductoModalOpen] = useState(false);
  const [productoEditando, setProductoEditando] = useState<MenuItem | null>(null);
  const [isUsuarioModalOpen, setIsUsuarioModalOpen] = useState(false);
  const [usuarioEditando, setUsuarioEditando] = useState<User | null>(null);
  const [isBotonModalOpen, setIsBotonModalOpen] = useState(false);
  const [botonEditando, setBotonEditando] = useState<IoTDevice | null>(null);
  const [isMesaModalOpen, setIsMesaModalOpen] = useState(false);
  const [mesaEditando, setMesaEditando] = useState<TableInfo | null>(null);
  const [isConfirmBajaModalOpen, setIsConfirmBajaModalOpen] = useState(false);
  const [usuarioBaja, setUsuarioBaja] = useState<User | null>(null);
  const [isConfirmEliminarModalOpen, setIsConfirmEliminarModalOpen] = useState(false);
  const [productoAEliminar, setProductoAEliminar] = useState<MenuItem | null>(null);

  const mostrarCobroModal = (tableId: string) => {
    const folioConsecutivo = FolioSequencer.obtenerSiguienteFolioCobro(ticketsRegistrados);
    setTables((prev) => {
      const mesaObjetivo = prev.find((t) => t.id === tableId);
      const folioAnteriorMesa = mesaObjetivo?.currentOrder?.folio;
      return prev.map((t) => {
        if (!t.currentOrder) return t;
        if (t.id === tableId) {
          return {
            ...t,
            currentOrder: {
              ...t.currentOrder,
              folio: folioConsecutivo,
            },
          };
        }
        if (t.currentOrder.folio === folioConsecutivo && typeof folioAnteriorMesa === 'number') {
          return {
            ...t,
            currentOrder: {
              ...t.currentOrder,
              folio: folioAnteriorMesa,
            },
          };
        }
        return t;
      });
    });
    selectTable(tableId);
    setIsCobroModalOpen(true);
  };

  const cerrarCobroModal = () => setIsCobroModalOpen(false);

  const mostrarAddProductModal = () => {
    setProductoEditando(null);
    setIsProductoModalOpen(true);
  };

  const mostrarEditProductModal = (product: MenuItem) => {
    setProductoEditando(product);
    setIsProductoModalOpen(true);
  };

  const cerrarProductModal = () => {
    setIsProductoModalOpen(false);
    setProductoEditando(null);
  };

  const mostrarConfirmEliminarModal = (product: MenuItem) => {
    setProductoAEliminar(product);
    setIsConfirmEliminarModalOpen(true);
  };

  const cerrarConfirmEliminarModal = () => {
    setIsConfirmEliminarModalOpen(false);
    setProductoAEliminar(null);
  };

  const mostrarAddUserModal = () => {
    setUsuarioEditando(null);
    setIsUsuarioModalOpen(true);
  };
  const mostrarEditUserModal = (user: User) => {
    setUsuarioEditando(user);
    setIsUsuarioModalOpen(true);
  };
  const cerrarAddUserModal = () => {
    setIsUsuarioModalOpen(false);
    setUsuarioEditando(null);
  };

  const mostrarConfirmBajaModal = (user: User) => {
    setUsuarioBaja(user);
    setIsConfirmBajaModalOpen(true);
  };

  const cerrarConfirmBajaModal = () => {
    setIsConfirmBajaModalOpen(false);
    setUsuarioBaja(null);
  };

  const mostrarAddBotonModal = () => {
    setBotonEditando(null);
    setIsBotonModalOpen(true);
  };

  const mostrarEditBotonModal = (boton: IoTDevice) => {
    setBotonEditando(boton);
    setIsBotonModalOpen(true);
  };

  const cerrarAddBotonModal = () => {
    setIsBotonModalOpen(false);
    setBotonEditando(null);
  };

  const mostrarAddMesaModal = () => {
    setMesaEditando(null);
    setIsMesaModalOpen(true);
  };

  const mostrarEditMesaModal = (mesa: TableInfo) => {
    setMesaEditando(mesa);
    setIsMesaModalOpen(true);
  };

  const cerrarMesaModal = () => {
    setIsMesaModalOpen(false);
    setMesaEditando(null);
  };

  return {
    isCobroModalOpen,
    isProductoModalOpen,
    productoEditando,
    isUsuarioModalOpen,
    usuarioEditando,
    isBotonModalOpen,
    botonEditando,
    isMesaModalOpen,
    mesaEditando,
    isConfirmBajaModalOpen,
    usuarioBaja,
    isConfirmEliminarModalOpen,
    productoAEliminar,
    mostrarCobroModal,
    cerrarCobroModal,
    mostrarAddProductModal,
    mostrarEditProductModal,
    cerrarProductModal,
    mostrarConfirmEliminarModal,
    cerrarConfirmEliminarModal,
    mostrarAddUserModal,
    mostrarEditUserModal,
    cerrarAddUserModal,
    mostrarConfirmBajaModal,
    cerrarConfirmBajaModal,
    mostrarAddBotonModal,
    mostrarEditBotonModal,
    cerrarAddBotonModal,
    mostrarAddMesaModal,
    mostrarEditMesaModal,
    cerrarMesaModal,
  };
}
