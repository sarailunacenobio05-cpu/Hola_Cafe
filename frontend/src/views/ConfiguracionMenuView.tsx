import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Layers, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { STORAGE_KEYS } from '../constants';
import { usePaginatedList } from '../hooks';
import { CategoriaApiDTO, productoService, storageService } from '../services';
import { MenuItem } from '../types';
import { AdminLayout } from '../components/layout/AdminLayout';
import { PaginationBar } from '../components/ui/PaginationBar';
import { CategoriasModal } from '../components/modals/CategoriasModal';

const ITEMS_PER_PAGE = 10;

export const ConfiguracionMenuView: React.FC = () => {
  const {
    menuItems,
    mostrarAddProductModal,
    mostrarEditProductModal,
    mostrarConfirmEliminarModal,
  } = useApp();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Todas');
  const [statusFilter, setStatusFilter] = useState('Todos');
  const [categoriasApi, setCategoriasApi] = useState<CategoriaApiDTO[]>([]);
  const [isCategoriasModalOpen, setIsCategoriasModalOpen] = useState(false);

  const cargarCategorias = useCallback(async () => {
    try {
      const lista = await productoService.listarCategorias();
      setCategoriasApi(lista);
    } catch {
      // Silenciar error si aún no hay conexión
    }
  }, []);

  useEffect(() => {
    cargarCategorias();
  }, [cargarCategorias]);

  const categories = useMemo(
    () => [
      'Todas',
      ...Array.from(
        new Set([
          ...categoriasApi.map((c) => (c.nombre || '').trim()).filter(Boolean),
          ...menuItems.map((m) => (m.category || '').trim()).filter(Boolean),
        ]),
      ),
    ],
    [categoriasApi, menuItems],
  );

  const filtered = useMemo(
    () =>
      menuItems.filter((item) => {
        const matchSearch =
          item.name.toLowerCase().includes(search.toLowerCase()) ||
          item.description.toLowerCase().includes(search.toLowerCase());
        const matchCat =
          categoryFilter === 'Todas' ||
          (item.category || '').trim().toLowerCase() === categoryFilter.trim().toLowerCase();
        const matchStatus =
          statusFilter === 'Todos' ||
          (item.status || '').toUpperCase() === statusFilter.toUpperCase();
        return matchSearch && matchCat && matchStatus;
      }),
    [menuItems, search, categoryFilter, statusFilter],
  );

  const {
    items: paginatedItems,
    page: currentPage,
    setPage: setCurrentPage,
    totalPages,
    totalElements,
  } = usePaginatedList<MenuItem>({
    fetcher: (page) => {
      const descuentosGuardados = storageService.getJson<Record<string, number>>(
        STORAGE_KEYS.PRODUCT_DISCOUNTS,
        {},
      );
      return productoService.listarPaginado(
        {
          page,
          size: ITEMS_PER_PAGE,
          search: search.trim() || undefined,
          categoria: categoryFilter !== 'Todas' ? categoryFilter : undefined,
          estado: statusFilter !== 'Todos' ? statusFilter : undefined,
        },
        filtered,
        descuentosGuardados,
      );
    },
    deps: [search, categoryFilter, statusFilter, menuItems],
  });

  const agotadosCount = menuItems.filter((i) => i.status === 'AGOTADO').length;

  return (
    <AdminLayout sidebarSubTitle="MENÚ" breadcrumbTitle="Configuración de menú">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-black text-[#1E110A] tracking-tight">
            Configuración de menú
          </h1>
          <p className="text-xs sm:text-sm text-[#786B63] mt-1 font-medium">
            Agrega, modifica o elimina los productos que se ofrecen en el comandero y en la cocina.
          </p>
        </div>

        <div className="grid grid-cols-3 sm:inline-flex items-stretch sm:items-center bg-white border border-[#E5DCD3] rounded-2xl overflow-hidden w-full sm:w-auto self-start md:self-auto shadow-2xs divide-x divide-[#E5DCD3]">
          <div className="px-3 sm:px-5 py-2.5 sm:py-3 text-center sm:min-w-[95px]">
            <span className="block text-[10px] sm:text-[11px] font-semibold text-[#8C7D73]">Productos</span>
            <span className="text-lg sm:text-2xl font-black text-[#1E110A] leading-tight">
              {menuItems.length}
            </span>
          </div>
          <div className="px-3 sm:px-5 py-2.5 sm:py-3 text-center sm:min-w-[95px]">
            <span className="block text-[10px] sm:text-[11px] font-semibold text-[#8C7D73]">Categorías</span>
            <span className="text-lg sm:text-2xl font-black text-[#1E110A] leading-tight">
              {categories.length - 1}
            </span>
          </div>
          <div className="px-3 sm:px-5 py-2.5 sm:py-3 text-center sm:min-w-[95px]">
            <span className="block text-[10px] sm:text-[11px] font-semibold text-[#8C7D73]">Agotados</span>
            <span className="text-lg sm:text-2xl font-black text-[#DF7B1B] leading-tight">
              {agotadosCount}
            </span>
          </div>
        </div>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-[#E5DCD3] shadow-2xs flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto flex-1">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8C7D73]" />
            <input
              type="text"
              placeholder="Buscar producto..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-9 pr-3 py-2 bg-white border border-[#D5C7BA] rounded-xl text-xs font-semibold text-[#1E110A] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5 text-xs w-full sm:w-auto">
            <span className="text-[#8C7D73] font-semibold shrink-0">Categoría:</span>
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="flex-1 sm:flex-none bg-white border border-[#D5C7BA] rounded-xl px-3 py-2 text-xs font-bold text-[#1E110A] focus:outline-none min-w-0"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 text-xs w-full sm:w-auto">
            <span className="text-[#8C7D73] font-semibold shrink-0">Estado:</span>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="flex-1 sm:flex-none bg-white border border-[#D5C7BA] rounded-xl px-3 py-2 text-xs font-bold text-[#1E110A] focus:outline-none"
            >
              <option value="Todos">Todos</option>
              <option value="DISPONIBLE">Disponible</option>
              <option value="AGOTADO">Agotado</option>
              <option value="OCULTO">Oculto</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full md:w-auto shrink-0">
          <button
            type="button"
            onClick={() => setIsCategoriasModalOpen(true)}
            className="w-full sm:w-auto px-4 py-2.5 bg-[#FAF8F5] hover:bg-amber-50 border border-[#D5C7BA] hover:border-[#DF7B1B] text-[#1E110A] rounded-xl text-xs font-black transition-all shadow-2xs flex items-center justify-center gap-1.5 shrink-0"
          >
            <Layers className="w-4 h-4 text-[#8B4513]" />
            <span>Categorías</span>
          </button>

          <button
            onClick={mostrarAddProductModal}
            className="w-full sm:w-auto px-5 py-2.5 bg-[#DF7B1B] hover:bg-[#C96910] text-white rounded-xl text-xs font-black transition-all shadow-md flex items-center justify-center gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Nuevo producto</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#E5DCD3] shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#F5EFEB] flex items-center justify-between gap-2">
          <h2 className="text-base font-black text-[#1E110A]">Productos del menú</h2>
          <span className="text-xs font-bold text-[#8C7D73] bg-[#FAF8F5] border border-[#E5DCD3] px-3 py-1 rounded-lg shrink-0">
            {totalElements} productos
          </span>
        </div>

        {/* Vista móvil en tarjetas */}
        <div className="md:hidden divide-y divide-[#F5EFEB]">
          {paginatedItems.length === 0 ? (
            <p className="py-10 px-4 text-center text-xs font-semibold text-[#8C7D73]">
              No se encontraron productos con estos filtros.
            </p>
          ) : (
            paginatedItems.map((item) => (
              <div key={item.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold text-[#1E110A] text-sm leading-tight">{item.name}</p>
                    <p className="text-[11px] text-[#8C7D73] mt-0.5 line-clamp-2">
                      {item.description}
                    </p>
                  </div>
                  <span className="font-black text-[#1E110A] text-sm shrink-0">
                    ${item.price.toFixed(2)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-semibold text-[#6E5A4E] bg-[#FAF8F5] border border-[#E5DCD3] px-2 py-0.5 rounded-md">
                    {item.category}
                  </span>
                  <span
                    className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${
                      item.status === 'DISPONIBLE'
                        ? 'bg-[#E6F7F0] text-[#059669]'
                        : item.status === 'AGOTADO'
                          ? 'bg-[#FEF3C7] text-[#D97706]'
                          : 'bg-[#F5EFEB] text-[#786B63]'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    onClick={() => mostrarEditProductModal(item)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-[#D5C7BA] hover:border-[#e59819] hover:text-[#e59819] text-[#231815] rounded-xl text-xs font-semibold shadow-2xs transition-all"
                  >
                    <Pencil className="w-3.5 h-3.5 text-[#7c6e65]" />
                    <span>Editar</span>
                  </button>
                  <button
                    onClick={() => mostrarConfirmEliminarModal(item)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-[#FFF5F5] border border-[#FECACA] hover:bg-[#FEE2E2] text-[#DC2626] rounded-xl text-xs font-semibold shadow-2xs transition-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Eliminar</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF8F5] text-[#8C7D73] font-bold border-b border-[#E5DCD3] uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3.5 px-6">PRODUCTO</th>
                <th className="py-3.5 px-6">CATEGORÍA</th>
                <th className="py-3.5 px-6">PRECIO</th>
                <th className="py-3.5 px-6">ESTADO</th>
                <th className="py-3.5 px-6 text-right">ACCIONES</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F5EFEB] font-medium text-[#1E110A]">
              {paginatedItems.map((item) => (
                <tr key={item.id} className="hover:bg-amber-50/20 transition-colors">
                  <td className="py-4 px-6">
                    <p className="font-bold text-[#1E110A] text-xs">{item.name}</p>
                    <p className="text-[11px] text-[#8C7D73] mt-0.5">{item.description}</p>
                  </td>
                  <td className="py-4 px-6">
                    <span className="text-[#6E5A4E] text-xs font-semibold">{item.category}</span>
                  </td>
                  <td className="py-4 px-6 font-black text-[#1E110A]">${item.price.toFixed(2)}</td>
                  <td className="py-4 px-6">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${
                        item.status === 'DISPONIBLE'
                          ? 'bg-[#E6F7F0] text-[#059669]'
                          : item.status === 'AGOTADO'
                            ? 'bg-[#FEF3C7] text-[#D97706]'
                            : 'bg-[#F5EFEB] text-[#786B63]'
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-right space-x-2">
                    <button
                      onClick={() => mostrarEditProductModal(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#D5C7BA] hover:border-[#e59819] hover:text-[#e59819] text-[#231815] rounded-xl text-xs font-semibold shadow-2xs transition-all"
                    >
                      <Pencil className="w-3.5 h-3.5 text-[#7c6e65]" />
                      <span>Editar</span>
                    </button>
                    <button
                      onClick={() => mostrarConfirmEliminarModal(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FFF5F5] border border-[#FECACA] hover:bg-[#FEE2E2] text-[#DC2626] rounded-xl text-xs font-semibold shadow-2xs transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Eliminar</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <PaginationBar
          currentPage={currentPage}
          totalPages={totalPages}
          pageSize={ITEMS_PER_PAGE}
          summaryLeft={
            <span>
              Mostrando{' '}
              {totalElements === 0 ? 0 : Math.min(totalElements, (currentPage - 1) * ITEMS_PER_PAGE + 1)}
              -{Math.min(totalElements, currentPage * ITEMS_PER_PAGE)} de {totalElements} productos
            </span>
          }
          onPageChange={setCurrentPage}
        />
      </div>

      <CategoriasModal
        isOpen={isCategoriasModalOpen}
        onClose={() => setIsCategoriasModalOpen(false)}
        onChanged={cargarCategorias}
      />
    </AdminLayout>
  );
};
