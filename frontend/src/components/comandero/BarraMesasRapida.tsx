import React from 'react';
import { Bell, ChefHat, RefreshCw, Utensils } from 'lucide-react';
import { BarAlert } from '../../models';
import { TableInfo } from '../../types';

interface BarraMesasRapidaProps {
  numeroMesaFormateado: string;
  tables: TableInfo[];
  barAlerts: BarAlert[];
  currentTableId: string;
  onSelectTable: (tableId: string) => void;
  onVerMapaMesas: () => void;
}

export const BarraMesasRapida: React.FC<BarraMesasRapidaProps> = ({
  numeroMesaFormateado,
  tables,
  barAlerts,
  currentTableId,
  onSelectTable,
  onVerMapaMesas,
}) => {
  return (
    <div className="bg-white/80 border border-[#D5C7BA] rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3 mt-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1.5 bg-[#FAF8F5] border border-[#E5DCD3] rounded-xl px-3 py-1.5 text-xs font-bold text-[#1E110A]">
          <Utensils className="w-3.5 h-3.5 text-[#8B4513]" />
          <span>Mesa {numeroMesaFormateado}</span>
        </div>

        <div className="flex items-center gap-1 flex-wrap">
          {tables.map((t) => {
            const alertaMesa = barAlerts.find((a) => a.tableId === t.id);
            const tieneAlerta = Boolean(t.hasAlert || alertaMesa);
            const esCocina =
              alertaMesa?.tipo === 'cocina' ||
              (!alertaMesa && t.alertType === 'Pedido listo en cocina');
            const esCancelacion = alertaMesa?.tipo === 'cocina-cancelacion';

            const activeClass = !tieneAlerta
              ? 'bg-[#7B3F00] text-white shadow-2xs'
              : esCancelacion
                ? 'bg-[#D97706] text-white shadow-sm ring-2 ring-[#FDE68A]'
                : esCocina
                  ? 'bg-[#059669] text-white shadow-sm ring-2 ring-[#A7F3D0]'
                  : 'bg-[#D32F2F] text-white shadow-sm ring-2 ring-[#FECACA]';

            const inactiveClass = !tieneAlerta
              ? 'bg-white border border-[#E5DCD3] text-[#6E5A4E] hover:text-[#1E110A]'
              : esCancelacion
                ? 'bg-[#FFFBEB] border-2 border-[#D97706] text-[#B45309] animate-pulse shadow-xs'
                : esCocina
                  ? 'bg-[#ECFDF5] border-2 border-[#059669] text-[#047857] animate-pulse shadow-xs'
                  : 'bg-[#FFF5F5] border-2 border-[#D32F2F] text-[#D32F2F] animate-pulse shadow-xs';

            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectTable(t.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all inline-flex items-center gap-1 ${
                  t.id === currentTableId ? activeClass : inactiveClass
                }`}
              >
                {tieneAlerta &&
                  (esCocina || esCancelacion ? (
                    <ChefHat className="w-3 h-3 shrink-0" />
                  ) : (
                    <Bell className="w-3 h-3 shrink-0" />
                  ))}
                <span>{t.id}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onVerMapaMesas}
          className="px-3.5 py-1.5 bg-[#7B3F00] hover:bg-[#683500] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
          <span>Ver Mapa de Mesas</span>
        </button>
      </div>
    </div>
  );
};
