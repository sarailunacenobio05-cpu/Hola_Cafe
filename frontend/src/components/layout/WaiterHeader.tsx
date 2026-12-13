import React from 'react';
import { LayoutGrid, LogOut, UtensilsCrossed } from 'lucide-react';
import { useApp } from '../../context/AppContext';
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
  const { activeTableId, tables, selectTable, setActiveView, logout } = useApp();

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
      className={`px-6 py-4 flex items-center justify-between border-b border-[#E7DDD3] bg-[#F5EFEB] shrink-0 ${
        sticky ? 'sticky top-0 z-10' : ''
      }`}
    >
      <div className="flex items-center gap-3">
        <Logo size="md" variant="badge-only" />
        <span className="font-extrabold text-[#1E110A] text-xl tracking-tight leading-none">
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

      <div className="flex items-center gap-4">
        <AlertaBarraPopover />
        <UsuarioPerfilNavbar />
        <button
          type="button"
          onClick={logout}
          className="flex items-center gap-1.5 text-xs font-semibold text-[#6E5A4E] hover:text-[#1E110A] transition-colors ml-1"
        >
          <LogOut className="w-3.5 h-3.5 text-[#6E5A4E]" />
          <span className="hidden sm:inline">Cerrar sesión</span>
        </button>
      </div>
    </header>
  );
};
