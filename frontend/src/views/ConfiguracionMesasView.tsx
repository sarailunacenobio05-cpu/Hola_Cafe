import React, { useMemo, useState } from 'react';
import Swal from 'sweetalert2';
import {
  CheckCircle2,
  Edit3,
  LayoutGrid,
  Plus,
  Radio,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Mesa } from '../models';
import { TableInfo } from '../types';
import { AdminLayout } from '../components/layout/AdminLayout';
import { PaginationBar } from '../components/ui/PaginationBar';
import { escapeHtml, formatMesaLabel } from '../utils/formatters';

const FILAS_POR_PAGINA = 10;

type StatusFilter = 'Todas' | 'Disponibles' | 'En servicio' | 'Reservadas';

const isEnServicio = (table: TableInfo) =>
  Boolean(table.currentOrder) ||
  (!Mesa.isStatusLibre(table.status) && table.status !== 'Reservada');

const getStatusBadgeClass = (table: TableInfo) => {
  if (table.status === 'Reservada') {
    return 'bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]';
  }
  if (isEnServicio(table)) {
    return 'bg-[#FFF7ED] text-[#C2410C] border border-[#FDBA74]';
  }
  return 'bg-[#E6F7F0] text-[#059669] border border-[#A7F3D0]';
};

export const ConfiguracionMesasView: React.FC = () => {
  const { tables, mostrarAddMesaModal, mostrarEditMesaModal, eliminarMesa } = useApp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('Todas');
  const [paginaActual, setPaginaActual] = useState(1);

  const sortedTables = useMemo(
    () => [...tables].sort((a, b) => a.number - b.number),
    [tables],
  );

  const totalCapacidad = useMemo(
    () => sortedTables.reduce((sum, t) => sum + (t.capacity || 0), 0),
    [sortedTables],
  );
  const enServicioCount = useMemo(
    () => sortedTables.filter((t) => isEnServicio(t)).length,
    [sortedTables],
  );
  const disponiblesCount = useMemo(
    () => sortedTables.length - enServicioCount,
    [sortedTables, enServicioCount],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sortedTables.filter((mesa) => {
      const matchSearch =
        !q ||
        mesa.id.toLowerCase().includes(q) ||
        formatMesaLabel(mesa.id).toLowerCase().includes(q) ||
        String(mesa.number).includes(q) ||
        (mesa.waiterName || '').toLowerCase().includes(q);

      if (!matchSearch) return false;
      if (statusFilter === 'Disponibles') {
        return !isEnServicio(mesa) && mesa.status !== 'Reservada';
      }
      if (statusFilter === 'Reservadas') {
        return mesa.status === 'Reservada';
      }
      if (statusFilter === 'En servicio') {
        return isEnServicio(mesa);
      }
      return true;
    });
  }, [sortedTables, search, statusFilter]);

  const totalPaginas = Math.max(1, Math.ceil(filtered.length / FILAS_POR_PAGINA));
  const safePage = Math.min(paginaActual, totalPaginas);
  const elementosPaginados = filtered.slice(
    (safePage - 1) * FILAS_POR_PAGINA,
    safePage * FILAS_POR_PAGINA,
  );

  const confirmarEliminarMesa = async (mesa: TableInfo) => {
    const result = await Swal.fire({
      title: `¿Eliminar ${formatMesaLabel(mesa.id)}?`,
      html: `Se eliminará la mesa <strong>${escapeHtml(mesa.id)}</strong> (${mesa.capacity} personas). Si tiene un botón IoT vinculado, quedará sin asignar.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#DC2626',
      cancelButtonColor: '#8C7D73',
      background: '#FAF8F5',
      color: '#1E110A',
    });

    if (result.isConfirmed) {
      await eliminarMesa(mesa.id);
    }
  };

  return (
    <AdminLayout sidebarSubTitle="MESAS" breadcrumbTitle="Gestión de mesas">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-black text-[#1E110A] tracking-tight">
            Gestión de mesas
          </h1>
          <p className="text-xs sm:text-sm text-[#786B63] mt-1 font-medium">
            Agrega nuevas mesas al salón y configura su capacidad, estado y mesero asignado.
          </p>
        </div>

        <button
          onClick={mostrarAddMesaModal}
          className="px-5 py-2.5 bg-[#DF7B1B] hover:bg-[#C96910] text-white rounded-xl text-xs font-black transition-all shadow-md flex items-center justify-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Agregar mesa</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-[#E5DCD3] shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-[#8C7D73] uppercase tracking-wider">
              MESAS REGISTRADAS
            </span>
            <LayoutGrid className="w-4 h-4 text-[#8C7D73]" />
          </div>
          <p className="text-2xl font-black text-[#1E110A] mt-2">{sortedTables.length}</p>
          <span className="text-[11px] text-[#8C7D73] mt-1">
            {totalCapacidad} lugares en total
          </span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#E5DCD3] shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-[#8C7D73] uppercase tracking-wider">
              DISPONIBLES / RESERVADAS
            </span>
            <CheckCircle2 className="w-4 h-4 text-[#059669]" />
          </div>
          <p className="text-2xl font-black text-[#059669] mt-2">{disponiblesCount}</p>
          <span className="text-[11px] text-[#8C7D73] mt-1">Listas para recibir clientes</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#E5DCD3] shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-[#8C7D73] uppercase tracking-wider">
              EN SERVICIO
            </span>
            <Users className="w-4 h-4 text-[#DF7B1B]" />
          </div>
          <p className="text-2xl font-black text-[#DF7B1B] mt-2">{enServicioCount}</p>
          <span className="text-[11px] text-[#8C7D73] mt-1">Con comanda o atención activa</span>
        </div>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-[#E5DCD3] shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8C7D73]" />
          <input
            type="text"
            placeholder="Buscar por número, código o mesero..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPaginaActual(1);
            }}
            className="w-full pl-9 pr-3 py-2 bg-white border border-[#D5C7BA] rounded-xl text-xs font-semibold text-[#1E110A] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          <span className="text-[#8C7D73] font-semibold shrink-0">Estado:</span>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as StatusFilter);
              setPaginaActual(1);
            }}
            className="flex-1 sm:flex-none bg-white border border-[#D5C7BA] rounded-xl px-3 py-2 text-xs font-bold text-[#1E110A] focus:outline-none"
          >
            <option value="Todas">Todas</option>
            <option value="Disponibles">Disponibles</option>
            <option value="En servicio">En servicio</option>
            <option value="Reservadas">Reservadas</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#E5DCD3] shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#F5EFEB] flex items-center justify-between gap-2">
          <h2 className="text-base font-black text-[#1E110A]">Mesas del salón</h2>
          <span className="text-xs font-bold text-[#8C7D73] bg-[#FAF8F5] border border-[#E5DCD3] px-3 py-1 rounded-lg shrink-0">
            {filtered.length} mesas
          </span>
        </div>

        {/* Vista móvil en tarjetas */}
        <div className="md:hidden divide-y divide-[#F5EFEB]">
          {elementosPaginados.length === 0 ? (
            <p className="py-10 px-4 text-center text-xs font-semibold text-[#8C7D73]">
              No se encontraron mesas con estos filtros.
            </p>
          ) : (
            elementosPaginados.map((mesa) => {
              const ocupada = isEnServicio(mesa);
              return (
                <div key={mesa.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-10 h-10 rounded-xl bg-[#FAF8F5] border border-[#E5DCD3] font-mono font-black text-[#7B3F00] text-xs flex items-center justify-center shrink-0">
                        {mesa.id}
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold text-[#1E110A] text-sm">
                          {formatMesaLabel(mesa.id)}
                        </p>
                        <p className="text-[11px] text-[#8C7D73] font-semibold">
                          Capacidad: {mesa.capacity} {mesa.capacity === 1 ? 'persona' : 'personas'}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider shrink-0 ${getStatusBadgeClass(
                        mesa,
                      )}`}
                    >
                      {mesa.status}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#6E5A4E] font-semibold">
                    <span>Mesero: {mesa.waiterName || 'Sin asignar'}</span>
                    <span className="inline-flex items-center gap-1">
                      <Radio className="w-3 h-3 text-[#8C7D73]" />
                      {mesa.device ? mesa.device.id : 'Sin botón'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => mostrarEditMesaModal(mesa)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-[#D5C7BA] hover:border-[#e59819] text-[#231815] rounded-xl text-xs font-semibold shadow-2xs"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#7c6e65]" />
                      <span>Editar</span>
                    </button>
                    <button
                      type="button"
                      disabled={ocupada}
                      title={ocupada ? 'Libera la mesa antes de eliminarla' : 'Eliminar mesa'}
                      onClick={() => confirmarEliminarMesa(mesa)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-[#FFF5F5] border border-[#FECACA] hover:bg-[#FEE2E2] disabled:opacity-45 disabled:cursor-not-allowed text-[#DC2626] rounded-xl text-xs font-semibold shadow-2xs"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Eliminar</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Vista escritorio */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF8F5] text-[#8C7D73] font-bold border-b border-[#E5DCD3] uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3.5 px-6">MESA</th>
                <th className="py-3.5 px-6">CAPACIDAD</th>
                <th className="py-3.5 px-6">ESTADO</th>
                <th className="py-3.5 px-6">MESERO</th>
                <th className="py-3.5 px-6">BOTÓN IOT</th>
                <th className="py-3.5 px-6 text-right">ACCIONES</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F5EFEB] font-medium text-[#1E110A]">
              {elementosPaginados.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs font-semibold text-[#8C7D73]">
                    No se encontraron mesas con estos filtros.
                  </td>
                </tr>
              ) : (
                elementosPaginados.map((mesa) => {
                  const ocupada = isEnServicio(mesa);
                  return (
                    <tr key={mesa.id} className="hover:bg-amber-50/20 transition-colors">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2.5">
                          <span className="px-2 py-1 rounded-lg bg-[#FAF8F5] border border-[#E5DCD3] font-mono font-black text-[#7B3F00] text-[11px]">
                            {mesa.id}
                          </span>
                          <span className="font-bold text-[#1E110A] text-xs">
                            {formatMesaLabel(mesa.id)}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-6 font-bold text-[#1E110A]">
                        {mesa.capacity} {mesa.capacity === 1 ? 'persona' : 'personas'}
                      </td>
                      <td className="py-4 px-6">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${getStatusBadgeClass(
                            mesa,
                          )}`}
                        >
                          {mesa.status}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-[#6E5A4E] font-semibold">
                        {mesa.waiterName || 'Sin asignar'}
                      </td>
                      <td className="py-4 px-6">
                        {mesa.device ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E110A]">
                            <Radio className="w-3.5 h-3.5 text-[#DF7B1B]" />
                            {mesa.device.id}
                          </span>
                        ) : (
                          <span className="text-[#A8988D] font-medium">Sin botón</span>
                        )}
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => mostrarEditMesaModal(mesa)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#D5C7BA] hover:border-[#e59819] hover:text-[#e59819] text-[#231815] rounded-xl text-xs font-semibold shadow-2xs transition-all"
                          >
                            <Edit3 className="w-3.5 h-3.5 text-[#7c6e65]" />
                            <span>Editar</span>
                          </button>
                          <button
                            type="button"
                            disabled={ocupada}
                            title={ocupada ? 'Libera la mesa antes de eliminarla' : 'Eliminar mesa'}
                            onClick={() => confirmarEliminarMesa(mesa)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FFF5F5] border border-[#FECACA] hover:bg-[#FEE2E2] disabled:opacity-45 disabled:cursor-not-allowed text-[#DC2626] rounded-xl text-xs font-semibold shadow-2xs transition-all"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Eliminar</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <PaginationBar
          currentPage={safePage}
          totalPages={totalPaginas}
          pageSize={FILAS_POR_PAGINA}
          summaryLeft={
            <span>
              Mostrando{' '}
              {filtered.length === 0 ? 0 : (safePage - 1) * FILAS_POR_PAGINA + 1}-
              {Math.min(filtered.length, safePage * FILAS_POR_PAGINA)} de {filtered.length} mesas
            </span>
          }
          onPageChange={setPaginaActual}
        />
      </div>
    </AdminLayout>
  );
};
