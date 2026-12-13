import React from 'react';
import { LayoutGrid } from 'lucide-react';

export type MesasFilter = 'Todas' | 'Libres' | 'Ocupadas' | 'Atención';

interface MesasToolbarProps {
  activeFilter: MesasFilter;
  totalMesas: number;
  libresCount: number;
  ocupadasCount: number;
  alertasCount: number;
  onSelectFilter: (filter: MesasFilter) => void;
}

export const MesasToolbar: React.FC<MesasToolbarProps> = ({
  activeFilter,
  totalMesas,
  libresCount,
  ocupadasCount,
  alertasCount,
  onSelectFilter,
}) => {
  return (
    <div className="px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3 max-w-[1600px] w-full mx-auto">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onSelectFilter('Todas')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
            activeFilter === 'Todas'
              ? 'bg-[#3A1F13] text-white shadow-xs'
              : 'bg-white border border-[#D5C7BA] text-[#1E110A]'
          }`}
        >
          <LayoutGrid className="w-3.5 h-3.5 text-amber-500" />
          <span>Todo el Local ({totalMesas} Mesas)</span>
        </button>
      </div>

      <div className="flex items-center gap-2.5 overflow-x-auto pb-1 md:pb-0">
        <button
          type="button"
          onClick={() => onSelectFilter('Libres')}
          className={`px-3.5 py-1.5 rounded-xl border text-xs font-semibold transition-all flex items-center gap-2 ${
            activeFilter === 'Libres'
              ? 'ring-2 ring-stone-400 bg-white'
              : 'bg-white/80 border-[#D5C7BA]'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-[#059669]" />
          <span className="text-[10px] text-[#8C7D73] font-bold uppercase">LIBRES</span>
          <span className="font-extrabold text-[#1E110A]">
            {libresCount} {libresCount === 1 ? 'Mesa' : 'Mesas'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectFilter('Ocupadas')}
          className={`px-3.5 py-1.5 rounded-xl border text-xs font-semibold transition-all flex items-center gap-2 ${
            activeFilter === 'Ocupadas'
              ? 'ring-2 ring-amber-500 bg-white'
              : 'bg-white/80 border-[#D5C7BA]'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-[#DF7B1B]" />
          <span className="text-[10px] text-[#8C7D73] font-bold uppercase">OCUPADAS</span>
          <span className="font-extrabold text-[#1E110A]">
            {ocupadasCount} {ocupadasCount === 1 ? 'Mesa' : 'Mesas'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectFilter('Atención')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-2 shadow-xs transition-colors ${
            alertasCount > 0
              ? 'bg-[#D32F2F] text-white hover:bg-[#B71C1C]'
              : 'bg-white border border-[#D5C7BA] text-[#6E5A4E]'
          } ${activeFilter === 'Atención' ? 'ring-2 ring-red-400' : ''}`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              alertasCount > 0 ? 'bg-white animate-ping' : 'bg-[#059669]'
            }`}
          />
          <span className="text-[10px] uppercase tracking-wider">ATENCIÓN</span>
          <span>
            {alertasCount} {alertasCount === 1 ? 'Alerta' : 'Alertas'}
          </span>
        </button>
      </div>
    </div>
  );
};
