import React, { useEffect, useState } from 'react';
import { BellOff, BellRing, LayoutGrid, LogOut, UtensilsCrossed } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { pushService } from '../../services';
import { showToast } from '../../utils/alerts';
import { Logo } from '../Logo';
import { AlertaBarraPopover } from '../AlertaBarraPopover';
import { UsuarioPerfilNavbar } from '../UsuarioPerfilNavbar';

interface WaiterHeaderProps {
  activeTab: 'mesas' | 'comandero' | 'cobro';
  hideCenterNav?: boolean;
  centerSlot?: React.ReactNode;
  sticky?: boolean;
  onSelectMesas?: () => void;
  onSelectComandero?: () => void;
}

export const WaiterHeader: React.FC<WaiterHeaderProps> = ({
  activeTab,
  hideCenterNav = false,
  centerSlot,
  sticky = false,
  onSelectMesas,
  onSelectComandero,
}) => {
  const { activeTableId, tables, currentUser, selectTable, setActiveView, logout } = useApp();
  const [pushActivo, setPushActivo] = useState(false);
  const [cargandoPush, setCargandoPush] = useState(false);

  useEffect(() => {
    pushService
      .sincronizarSuscripcionExistente(currentUser)
      .then(setPushActivo)
      .catch(() => setPushActivo(false));
  }, [currentUser]);

  const handleTogglePush = async () => {
    if (cargandoPush) return;
    setCargandoPush(true);
    try {
      if (pushActivo) {
        await pushService.desuscribirDispositivo();
        setPushActivo(false);
        showToast({
          icon: 'info',
          title: 'Notificaciones del dispositivo desactivadas',
          timer: 2200,
        });
      } else {
        const res = await pushService.suscribirDispositivo(currentUser);
        if (res.ok) {
          setPushActivo(true);
          showToast({
            icon: 'success',
            title: 'Notificaciones push activadas',
            text: 'Recibirás avisos de cocina y mesas incluso con la pantalla apagada.',
            timer: 3000,
          });
        } else {
          showToast({
            icon: 'warning',
            title: 'No se pudieron activar las notificaciones',
            text: res.motivo,
            timer: 4200,
          });
        }
      }
    } finally {
      setCargandoPush(false);
    }
  };

  const handleGoMesas = () => {
    if (onSelectMesas) {
      onSelectMesas();
      return;
    }
    setActiveView('mapa-mesas');
  };

  const handleGoComandero = () => {
    if (onSelectComandero) {
      onSelectComandero();
      return;
    }
    if (!activeTableId && tables[0]) {
      selectTable(tables[0].id);
    }
    setActiveView('comandero');
  };

  return (
    <header
      className={`px-3 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-2 border-b border-[#E7DDD3] bg-[#F5EFEB] shrink-0 ${
        sticky ? 'sticky top-0 z-10' : ''
      }`}
    >
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <Logo size="md" variant="badge-only" />
        <span className="font-extrabold text-[#1E110A] text-base sm:text-xl tracking-tight leading-none truncate">
          ¡Hola, Café!
        </span>
      </div>

      {!hideCenterNav &&
        (centerSlot ? (
          centerSlot
        ) : (
          <div className="hidden sm:flex items-center bg-[#EDE3D8] rounded-xl p-1 gap-1 border border-[#D5C7BA]">
        <button
          type="button"
          onClick={activeTab === 'mesas' ? undefined : handleGoMesas}
          className={
            activeTab === 'mesas'
              ? 'px-3 py-1 text-xs font-bold text-[#1E110A] bg-white rounded-lg flex items-center gap-1.5 shadow-2xs'
              : 'px-3 py-1 text-xs font-semibold text-[#6E5A4E] hover:text-[#1E110A] rounded-lg flex items-center gap-1.5 transition-colors'
          }
        >
          <LayoutGrid className="w-3.5 h-3.5 text-[#8B4513]" />
          <span>Mesas</span>
        </button>
        <button
          type="button"
          onClick={activeTab === 'comandero' ? undefined : handleGoComandero}
          className={
            activeTab === 'comandero'
              ? 'px-3 py-1 text-xs font-bold text-[#1E110A] bg-white rounded-lg flex items-center gap-1.5 shadow-2xs'
              : 'px-3 py-1 text-xs font-semibold text-[#6E5A4E] hover:text-[#1E110A] rounded-lg flex items-center gap-1.5 transition-colors'
          }
        >
          <UtensilsCrossed className="w-3.5 h-3.5 text-[#8B4513]" />
          <span>Comandero</span>
        </button>
      </div>
        ))}

      <div className="flex items-center gap-2 sm:gap-4 shrink-0">
        <button
          type="button"
          onClick={handleTogglePush}
          disabled={cargandoPush}
          title={
            pushActivo
              ? 'Notificaciones push activas (toca para desactivar)'
              : 'Activar notificaciones push en este dispositivo'
          }
          className={`p-2 sm:px-2.5 sm:py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 border transition-colors disabled:opacity-50 ${
            pushActivo
              ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#047857]'
              : 'bg-white border-[#D5C7BA] text-[#6E5A4E] hover:text-[#1E110A]'
          }`}
        >
          {pushActivo ? (
            <BellRing className="w-3.5 h-3.5 text-[#059669]" />
          ) : (
            <BellOff className="w-3.5 h-3.5 text-[#8C7D73]" />
          )}
          <span className="hidden md:inline">{pushActivo ? 'Push ON' : 'Notificar'}</span>
        </button>
        <AlertaBarraPopover />
        <UsuarioPerfilNavbar />
        <button
          type="button"
          onClick={logout}
          aria-label="Cerrar sesión"
          className="flex items-center gap-1.5 text-xs font-semibold text-[#6E5A4E] hover:text-[#1E110A] transition-colors ml-0.5 sm:ml-1"
        >
          <LogOut className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-[#6E5A4E]" />
          <span className="hidden sm:inline">Cerrar sesión</span>
        </button>
      </div>
    </header>
  );
};
