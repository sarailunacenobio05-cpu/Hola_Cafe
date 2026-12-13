import React, { useState } from 'react';
import { esAlertaParaMesero, useApp } from '../context/AppContext';
import { Mesa } from '../models';
import { WaiterHeader } from '../components/layout/WaiterHeader';
import { MesasToolbar, type MesasFilter } from '../components/mesas/MesasToolbar';
import { MesaCard } from '../components/mesas/MesaCard';
import { showCancelTableConfirm, showToast } from '../utils/alerts';
import { formatMesaLabel } from '../utils/formatters';

export const MapaMesasView: React.FC = () => {
  const {
    tables,
    barAlerts,
    currentUser,
    selectTable,
    setActiveView,
    mostrarCobroModal,
    liberarMesaDirectamente,
    mesasAtendidas,
    marcarMesaAtendida,
  } = useApp();

  const visibleAlerts = barAlerts.filter((a) => esAlertaParaMesero(a, currentUser));
  const [activeFilter, setActiveFilter] = useState<MesasFilter>('Todas');

  const handleOpenComanda = (tableId: string) => {
    selectTable(tableId);
    setActiveView('comandero');
  };

  const handleCobrar = (tableId: string) => {
    selectTable(tableId);
    mostrarCobroModal(tableId);
  };

  const handleCancelarMesa = async (tableId: string) => {
    const confirmed = await showCancelTableConfirm(tableId);
    if (!confirmed) return;
    liberarMesaDirectamente(tableId);
    showToast({
      icon: 'success',
      title: `${formatMesaLabel(tableId)} liberada correctamente`,
      timer: 2200,
    });
  };

  const isTableLibre = (status: string) => Mesa.isStatusLibre(status);
  const hasActiveAlert = (tableId: string) => visibleAlerts.some((a) => a.tableId === tableId);

  const totalMesas = tables.length;
  const libresCount = tables.filter((t) => isTableLibre(t.status)).length;
  const ocupadasCount = tables.filter((t) => !isTableLibre(t.status)).length;
  const alertasCount = visibleAlerts.length;

  const filteredTables = tables.filter((table) => {
    if (activeFilter === 'Libres') return isTableLibre(table.status);
    if (activeFilter === 'Ocupadas') return !isTableLibre(table.status);
    if (activeFilter === 'Atención') return hasActiveAlert(table.id);
    return true;
  });

  return (
    <div className="min-h-screen bg-[#F5EFEB] text-[#1E110A] flex flex-col justify-between font-sans selection:bg-amber-100">
      <WaiterHeader activeTab="mesas" />

      <MesasToolbar
        activeFilter={activeFilter}
        totalMesas={totalMesas}
        libresCount={libresCount}
        ocupadasCount={ocupadasCount}
        alertasCount={alertasCount}
        onSelectFilter={setActiveFilter}
      />

      <div className="px-6 flex items-center justify-between max-w-[1600px] w-full mx-auto mb-3">
        <h2 className="text-lg font-black text-[#1E110A]">
          Mesas del Servicio ({filteredTables.length})
        </h2>
        <span className="text-xs text-[#786B63] font-medium hidden sm:block">
          Pulse sobre una mesa para abrir comanda o gestionar servicio
        </span>
      </div>

      <main className="flex-1 px-6 pb-8 max-w-[1600px] w-full mx-auto">
        {filteredTables.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E5DCD3] p-10 text-center space-y-2">
            <p className="text-sm font-black text-[#1E110A]">No hay mesas en este filtro</p>
            <p className="text-xs text-[#8C7D73]">
              Cambia el filtro superior para ver el resto de las mesas del salón.
            </p>
            <button
              type="button"
              onClick={() => setActiveFilter('Todas')}
              className="mt-2 px-4 py-2 bg-[#3A1F13] text-white rounded-xl text-xs font-bold"
            >
              Ver todas las mesas
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredTables.map((table) => (
              <MesaCard
                key={table.id}
                table={table}
                alertaMesa={visibleAlerts.find((a) => a.tableId === table.id)}
                fueAtendida={Boolean(mesasAtendidas[table.id])}
                onOpenComanda={handleOpenComanda}
                onCobrar={handleCobrar}
                onMarcarAtendida={marcarMesaAtendida}
                onCancelarMesa={handleCancelarMesa}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
};
