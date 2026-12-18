import React, { useMemo, useState } from 'react';
import Swal from 'sweetalert2';
import { BatteryWarning, Edit3, Plus, Radio, RefreshCw, Search, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BATTERY_THRESHOLDS } from '../constants';
import { usePaginatedList } from '../hooks';
import { mesaService } from '../services';
import { IoTDevice } from '../types';
import { AdminLayout } from '../components/layout/AdminLayout';
import { PaginationBar } from '../components/ui/PaginationBar';
import { escapeHtml, formatMesaLabel } from '../utils/formatters';

const FILAS_POR_PAGINA = 8;

const getBatteryBarColor = (percent: number) => {
  if (percent <= BATTERY_THRESHOLDS.CRITICAL) return 'bg-[#DC2626]';
  if (percent <= BATTERY_THRESHOLDS.LOW) return 'bg-[#F59E0B]';
  return 'bg-[#059669]';
};

export const BotonesAvisoView: React.FC = () => {
  const { iotDevices, mostrarAddBotonModal, mostrarEditBotonModal, eliminarBoton } = useApp();

  const [search, setSearch] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const totalBotones = iotDevices.length;
  const bateriaBajaCount = iotDevices.filter(
    (d) => d.batteryPercentage <= BATTERY_THRESHOLDS.LOW,
  ).length;
  const criticosCount = iotDevices.filter(
    (d) => d.batteryPercentage <= BATTERY_THRESHOLDS.CRITICAL,
  ).length;

  const filtered = useMemo(
    () =>
      iotDevices.filter(
        (dev) =>
          dev.id.toLowerCase().includes(search.toLowerCase()) ||
          dev.name.toLowerCase().includes(search.toLowerCase()) ||
          dev.tableId.toLowerCase().includes(search.toLowerCase()),
      ),
    [iotDevices, search],
  );

  const {
    items: elementosPaginados,
    page: paginaActual,
    setPage: setPaginaActual,
    totalPages: totalPaginas,
    totalElements,
    reload,
  } = usePaginatedList<IoTDevice>({
    fetcher: (page) =>
      mesaService.listarBotonesPaginado(
        {
          page,
          size: FILAS_POR_PAGINA,
          search: search.trim() || undefined,
        },
        filtered,
      ),
    deps: [search, iotDevices],
  });

  const confirmarEliminarBoton = async (device: IoTDevice) => {
    const result = await Swal.fire({
      title: '¿Eliminar dispositivo?',
      html: `Se eliminará el dispositivo <strong>${escapeHtml(device.id)}</strong> (${escapeHtml(
        device.name,
      )}). Esta acción no se puede deshacer.`,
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
      await eliminarBoton(device.id);
    }
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    reload();
    setTimeout(() => {
      setIsRefreshing(false);
    }, 500);
  };

  return (
    <AdminLayout sidebarSubTitle="BOTONES DE AVISO" breadcrumbTitle="Botones de Aviso">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-black text-[#1E110A] tracking-tight">
            Botones de Aviso
          </h1>
          <p className="text-xs sm:text-sm text-[#786B63] mt-1 font-medium">
            Supervisa la batería y la conexión de los botones de cada mesa.
          </p>
        </div>

        <button
          onClick={mostrarAddBotonModal}
          className="px-5 py-2.5 bg-[#DF7B1B] hover:bg-[#C96910] text-white rounded-xl text-xs font-black transition-all shadow-md flex items-center justify-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Agregar botón</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-[#E5DCD3] shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-[#8C7D73] uppercase tracking-wider">
              BOTONES REGISTRADOS
            </span>
            <Radio className="w-4 h-4 text-[#8C7D73]" />
          </div>
          <p className="text-2xl font-black text-[#1E110A] mt-2">{totalBotones}</p>
          <span className="text-[11px] text-[#8C7D73] mt-1">{totalBotones} mesas asignadas</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-[#E5DCD3] shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-[#8C7D73] uppercase tracking-wider">
              BATERÍA BAJA
            </span>
            <BatteryWarning className="w-4 h-4 text-[#DF7B1B]" />
          </div>
          <p className="text-2xl font-black text-[#DF7B1B] mt-2">{bateriaBajaCount}</p>
          <span className="text-[11px] text-[#8C7D73] mt-1">
            {criticosCount} crítico · {bateriaBajaCount - criticosCount} por reemplazar
          </span>
        </div>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-[#E5DCD3] shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-3 w-full sm:w-auto flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8C7D73]" />
            <input
              type="text"
              placeholder="Buscar por identificador o mesa..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPaginaActual(1);
              }}
              className="w-full pl-9 pr-3 py-2 bg-white border border-[#D5C7BA] rounded-xl text-xs font-semibold text-[#1E110A] focus:outline-none"
            />
          </div>
        </div>

        <button
          onClick={handleRefresh}
          className="w-full sm:w-auto px-4 py-2 bg-[#FAF8F5] hover:bg-stone-100 border border-[#D5C7BA] rounded-xl text-xs font-bold text-[#1E110A] flex items-center justify-center gap-1.5 transition-all shadow-2xs"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#DF7B1B]' : 'text-[#8C7D73]'}`}
          />
          <span>Actualizar</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-[#E5DCD3] shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#F5EFEB] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-black text-[#1E110A]">Dispositivos registrados</h2>
            <span className="text-xs font-bold text-[#8C7D73] bg-[#FAF8F5] border border-[#E5DCD3] px-2.5 py-0.5 rounded-lg shrink-0">
              {totalElements} botones
            </span>
          </div>
          <span className="text-xs font-semibold text-[#DF7B1B]">Con atención primero</span>
        </div>

        {/* Vista móvil en tarjetas */}
        <div className="md:hidden divide-y divide-[#F5EFEB]">
          {elementosPaginados.map((device) => (
            <div key={device.id} className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="p-1.5 rounded-lg bg-[#FAF8F5] border border-[#E5DCD3] text-[#8C7D73] shrink-0">
                    <Radio className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-bold text-[#1E110A] text-sm truncate">{device.id}</p>
                    <p className="text-[11px] text-[#8C7D73] truncate">{device.name}</p>
                  </div>
                </div>
                <span className="text-xs font-bold text-[#1E110A] bg-[#FAF8F5] border border-[#E5DCD3] px-2.5 py-1 rounded-lg shrink-0">
                  {device.tableId ? formatMesaLabel(device.tableId) : 'Sin asignar'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex-1 bg-[#F5EFEB] h-2 rounded-full overflow-hidden border border-[#E5DCD3]">
                  <div
                    className={`h-full ${getBatteryBarColor(device.batteryPercentage)}`}
                    style={{ width: `${device.batteryPercentage}%` }}
                  />
                </div>
                <span
                  className={`text-xs font-black shrink-0 ${
                    device.batteryPercentage <= BATTERY_THRESHOLDS.CRITICAL
                      ? 'text-[#DC2626]'
                      : device.batteryPercentage <= BATTERY_THRESHOLDS.LOW
                        ? 'text-[#DF7B1B]'
                        : 'text-[#1E110A]'
                  }`}
                >
                  {device.batteryPercentage}%
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => mostrarEditBotonModal(device)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-[#D5C7BA] hover:border-[#e59819] text-[#231815] rounded-xl text-xs font-semibold shadow-2xs"
                >
                  <Edit3 className="w-3.5 h-3.5 text-[#7c6e65]" />
                  <span>Editar</span>
                </button>
                <button
                  type="button"
                  onClick={() => confirmarEliminarBoton(device)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-[#D5C7BA] hover:border-red-300 hover:bg-red-50 hover:text-red-700 text-[#7c6e65] rounded-xl text-xs font-semibold shadow-2xs"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Eliminar</span>
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF8F5] text-[#8C7D73] font-bold border-b border-[#E5DCD3] uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3.5 px-6">DISPOSITIVO</th>
                <th className="py-3.5 px-6">MESA ASIGNADA</th>
                <th className="py-3.5 px-6">BATERÍA</th>
                <th className="py-3.5 px-6 text-right">ACCIONES</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F5EFEB] font-medium text-[#1E110A]">
              {elementosPaginados.map((device) => (
                <tr key={device.id} className="hover:bg-amber-50/20 transition-colors">
                  <td className="py-4 px-6 flex items-center gap-2.5">
                    <span className="p-1.5 rounded-lg bg-[#FAF8F5] border border-[#E5DCD3] text-[#8C7D73]">
                      <Radio className="w-3.5 h-3.5" />
                    </span>
                    <div>
                      <p className="font-bold text-[#1E110A] text-xs">{device.id}</p>
                      <p className="text-[11px] text-[#8C7D73]">{device.name}</p>
                    </div>
                  </td>
                  <td className="py-4 px-6 font-semibold text-[#1E110A]">
                    {device.tableId ? formatMesaLabel(device.tableId) : 'Sin asignar'}
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-2">
                      <div className="w-20 bg-[#F5EFEB] h-2 rounded-full overflow-hidden border border-[#E5DCD3]">
                        <div
                          className={`h-full ${getBatteryBarColor(device.batteryPercentage)}`}
                          style={{ width: `${device.batteryPercentage}%` }}
                        />
                      </div>
                      <span
                        className={`font-black ${
                          device.batteryPercentage <= BATTERY_THRESHOLDS.CRITICAL
                            ? 'text-[#DC2626]'
                            : device.batteryPercentage <= BATTERY_THRESHOLDS.LOW
                              ? 'text-[#DF7B1B]'
                              : 'text-[#1E110A]'
                        }`}
                      >
                        {device.batteryPercentage}%
                      </span>
                    </div>
                  </td>
                  <td className="py-4 px-6 text-right">
                    <div className="inline-flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => mostrarEditBotonModal(device)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#D5C7BA] hover:border-[#e59819] hover:text-[#e59819] text-[#231815] rounded-xl text-xs font-semibold shadow-2xs transition-all"
                        title="Editar botón"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-[#7c6e65]" />
                        <span>Editar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => confirmarEliminarBoton(device)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#D5C7BA] hover:border-red-300 hover:bg-red-50 hover:text-red-700 text-[#7c6e65] rounded-xl text-xs font-semibold shadow-2xs transition-all"
                        title="Eliminar dispositivo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Eliminar</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <PaginationBar
          currentPage={paginaActual}
          totalPages={totalPaginas}
          pageSize={FILAS_POR_PAGINA}
          onPageChange={setPaginaActual}
        />
      </div>
    </AdminLayout>
  );
};
