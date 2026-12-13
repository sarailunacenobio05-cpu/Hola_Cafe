import React from 'react';
import { Bell, RefreshCw, Utensils } from 'lucide-react';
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
            const tieneAlerta =
              t.hasAlert ||
              barAlerts.some((a) => a.tableId === t.id && (!a.tipo || a.tipo === 'boton'));
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectTable(t.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all inline-flex items-center gap-1 ${
                  t.id === currentTableId
                    ? tieneAlerta
                      ? 'bg-[#D32F2F] text-white shadow-sm ring-2 ring-[#FECACA]'
                      : 'bg-[#7B3F00] text-white shadow-2xs'
                    : tieneAlerta
                      ? 'bg-[#FFF5F5] border-2 border-[#D32F2F] text-[#D32F2F] animate-pulse shadow-xs'
                      : 'bg-white border border-[#E5DCD3] text-[#6E5A4E] hover:text-[#1E110A]'
                }`}
              >
                {tieneAlerta && <Bell className="w-3 h-3 shrink-0" />}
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
