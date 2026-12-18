import React, { useMemo, useState } from 'react';
import Swal from 'sweetalert2';
import { Blobatar } from '@blobatar/react';
import { CalendarDays, Mail, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { usePaginatedList } from '../hooks';
import { usuarioService } from '../services';
import { User } from '../types';
import { AdminLayout } from '../components/layout/AdminLayout';
import { PaginationBar } from '../components/ui/PaginationBar';
import { GoogleIcon } from '../components/ui/BrandIcons';
import { escapeHtml } from '../utils/formatters';

const FILAS_POR_PAGINA = 5;

const getRoleBadgeClass = (role: User['role']) => {
  if (role === 'Administrador') return 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]';
  if (role === 'Cocinero') return 'bg-[#E0F2FE] text-[#0369A1] border-[#BAE6FD]';
  return 'bg-[#E6F7F0] text-[#059669] border-[#A7F3D0]';
};

export const ConfiguracionUsuariosView: React.FC = () => {
  const {
    users,
    currentUser,
    mostrarAddUserModal,
    mostrarConfirmBajaModal,
    actualizarRolUsuario,
  } = useApp();

  const [search, setSearch] = useState('');
  const activosCount = users.filter((u) => u.status === 'ACTIVO').length;

  const filteredUsers = useMemo(
    () =>
      users.filter((user) => {
        const q = search.toLowerCase();
        return (
          user.name.toLowerCase().includes(q) ||
          user.username.toLowerCase().includes(q) ||
          user.role.toLowerCase().includes(q)
        );
      }),
    [users, search],
  );

  const {
    items: elementosPaginados,
    page: paginaActual,
    setPage: setPaginaActual,
    totalPages: totalPaginas,
    totalElements,
  } = usePaginatedList<User>({
    fetcher: (page) =>
      usuarioService.listarPaginado(
        {
          page,
          size: FILAS_POR_PAGINA,
          search: search.trim() || undefined,
        },
        filteredUsers,
      ),
    deps: [search, users],
  });

  const handleEditarRol = async (user: User) => {
    const res = await Swal.fire({
      title: 'Cambiar rol de usuario',
      html: `<p style="font-size:13px;color:#5C4E45;margin-bottom:8px;">Selecciona el nuevo rol para <strong>${escapeHtml(user.name)}</strong> (${escapeHtml(user.username)}).</p>`,
      input: 'select',
      inputOptions: {
        Administrador: 'Administrador',
        Mesero: 'Mesero',
        Cocinero: 'Cocinero',
      },
      inputValue: user.role,
      showCancelButton: true,
      confirmButtonText: 'Guardar rol',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#DF7B1B',
      cancelButtonColor: '#786B63',
      reverseButtons: true,
      background: '#FFFFFF',
      color: '#1E110A',
      customClass: {
        popup: 'rounded-2xl shadow-xl border border-[#EFE6DA]',
        title: 'text-[#1E110A] font-extrabold text-xl',
        confirmButton: 'rounded-xl px-5 py-2.5 font-bold',
        cancelButton: 'rounded-xl px-5 py-2.5 font-bold',
      },
    });

    if (res.isConfirmed && res.value && res.value !== user.role) {
      await actualizarRolUsuario(user.id, res.value as User['role']);
    }
  };

  return (
    <AdminLayout sidebarSubTitle="USUARIOS" breadcrumbTitle="Configuración de usuarios">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-black text-[#1E110A] tracking-tight">
            Configuración de usuarios
          </h1>
          <p className="text-xs sm:text-sm text-[#786B63] mt-1 font-medium">
            Administra las cuentas del personal y asigna sus credenciales para ingresar al sistema.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:inline-flex items-stretch sm:items-center bg-white border border-[#E5DCD3] rounded-2xl overflow-hidden w-full sm:w-auto self-start md:self-auto shadow-2xs divide-x divide-[#E5DCD3]">
          <div className="px-4 sm:px-5 py-2.5 sm:py-3 text-center sm:min-w-[120px]">
            <span className="block text-[10px] sm:text-[11px] font-semibold text-[#8C7D73]">Usuarios activos</span>
            <span className="text-lg sm:text-2xl font-black text-[#1E110A] leading-tight">
              {activosCount}
            </span>
          </div>
          <div className="px-4 sm:px-5 py-2.5 sm:py-3 text-center sm:min-w-[120px]">
            <span className="block text-[10px] sm:text-[11px] font-semibold text-[#8C7D73]">
              Total de usuarios
            </span>
            <span className="text-lg sm:text-2xl font-black text-[#1E110A] leading-tight">
              {users.length}
            </span>
          </div>
        </div>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-[#E5DCD3] shadow-2xs flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8C7D73]" />
          <input
            type="text"
            placeholder="Buscar por nombre o correo..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPaginaActual(1);
            }}
            className="w-full pl-9 pr-3 py-2 bg-white border border-[#D5C7BA] rounded-xl text-xs font-semibold text-[#1E110A] focus:outline-none"
          />
        </div>

        <button
          onClick={mostrarAddUserModal}
          className="w-full md:w-auto px-5 py-2.5 bg-[#DF7B1B] hover:bg-[#C96910] text-white rounded-xl text-xs font-black transition-all shadow-md flex items-center justify-center gap-1.5 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Añadir usuario</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-[#E5DCD3] shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#F5EFEB] flex items-center justify-between gap-2">
          <h2 className="text-base font-black text-[#1E110A]">Usuarios registrados</h2>
          <span className="text-xs font-bold text-[#8C7D73] bg-[#FAF8F5] border border-[#E5DCD3] px-3 py-1 rounded-lg shrink-0">
            {totalElements} usuarios
          </span>
        </div>

        {/* Vista móvil en tarjetas */}
        <div className="md:hidden divide-y divide-[#F5EFEB]">
          {elementosPaginados.map((user) => {
            const esSesionActual =
              currentUser?.id === user.id || currentUser?.username === user.username;
            const esGoogle = user.authMethod === 'Google';
            return (
              <div key={user.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Blobatar
                      name={user.username || user.name}
                      size={36}
                      className="w-9 h-9 rounded-full border border-[#D5C7BA] shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-bold text-[#1E110A] text-sm truncate">{user.name}</p>
                      <p className="font-mono text-[11px] text-[#6E5A4E] truncate">{user.username}</p>
                    </div>
                  </div>
                  <span
                    className={`inline-block px-2 py-0.5 rounded-lg border text-[10px] font-extrabold tracking-wide shrink-0 ${getRoleBadgeClass(
                      user.role,
                    )}`}
                  >
                    {user.role}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#6E5A4E]">
                  {esGoogle ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white border border-[#D5C7BA] font-bold text-[#1E110A]">
                      <GoogleIcon className="w-3 h-3 shrink-0" />
                      <span>Google</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FAF8F5] border border-[#E5DCD3] font-bold">
                      <Mail className="w-3 h-3 text-[#8B4513]" />
                      <span>Correo</span>
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <CalendarDays className="w-3 h-3 text-[#A8988D]" />
                    <span>{user.registeredAt || '—'}</span>
                  </span>
                </div>

                {esSesionActual ? (
                  <span className="inline-flex items-center px-3 py-1 bg-[#FAF8F5] border border-[#E5DCD3] text-[#8C7D73] rounded-xl text-[11px] font-semibold">
                    Tu cuenta actual
                  </span>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleEditarRol(user)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#FAF8F5] hover:bg-amber-50 border border-[#D5C7BA] text-[#6E5A4E] text-xs font-bold"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Cambiar rol</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => mostrarConfirmBajaModal(user)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-[#FFF5F5] border border-[#FECACA] hover:bg-[#FEE2E2] text-[#DC2626] rounded-xl text-xs font-semibold"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Eliminar</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF8F5] text-[#8C7D73] font-bold border-b border-[#E5DCD3] uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3.5 px-6">USUARIO</th>
                <th className="py-3.5 px-6">CORREO ELECTRÓNICO</th>
                <th className="py-3.5 px-6">MÉTODO DE ACCESO</th>
                <th className="py-3.5 px-6">FECHA DE REGISTRO</th>
                <th className="py-3.5 px-6">ROL EN EL SISTEMA</th>
                <th className="py-3.5 px-6 text-right">ACCIONES</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F5EFEB] font-medium text-[#1E110A]">
              {elementosPaginados.map((user) => {
                const esSesionActual =
                  currentUser?.id === user.id || currentUser?.username === user.username;
                const esGoogle = user.authMethod === 'Google';
                return (
                  <tr key={user.id} className="hover:bg-amber-50/20 transition-colors">
                    <td className="py-4 px-6 flex items-center gap-3">
                      <Blobatar
                        name={user.username || user.name}
                        size={34}
                        className="w-8 h-8 rounded-full border border-[#D5C7BA] shrink-0"
                      />
                      <p className="font-bold text-[#1E110A] text-xs">{user.name}</p>
                    </td>
                    <td className="py-4 px-6 font-mono text-[#6E5A4E]">{user.username}</td>
                    <td className="py-4 px-6">
                      {esGoogle ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-[#D5C7BA] text-[11px] font-bold text-[#1E110A] shadow-2xs">
                          <GoogleIcon className="w-3.5 h-3.5 shrink-0" />
                          <span>Google</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FAF8F5] border border-[#E5DCD3] text-[11px] font-bold text-[#6E5A4E]">
                          <Mail className="w-3.5 h-3.5 text-[#8B4513]" />
                          <span>Correo</span>
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-6 text-[#6E5A4E]">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                        <CalendarDays className="w-3.5 h-3.5 text-[#A8988D]" />
                        <span>{user.registeredAt || '—'}</span>
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <div className="inline-flex items-center gap-2">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-lg border text-[11px] font-extrabold tracking-wide ${getRoleBadgeClass(
                            user.role,
                          )}`}
                        >
                          {user.role}
                        </span>
                        {!esSesionActual && (
                          <button
                            type="button"
                            onClick={() => handleEditarRol(user)}
                            title={`Cambiar rol de ${user.name}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAF8F5] hover:bg-amber-50 border border-[#D5C7BA] hover:border-[#DF7B1B] text-[#6E5A4E] hover:text-[#B45309] text-[11px] font-bold transition-colors"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>Editar</span>
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-6 text-right">
                      {esSesionActual ? (
                        <span
                          className="inline-flex items-center px-3 py-1.5 bg-[#FAF8F5] border border-[#E5DCD3] text-[#8C7D73] rounded-xl text-[11px] font-semibold"
                          title="No puedes eliminar ni cambiar el rol de tu propia cuenta activa"
                        >
                          Actual
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => mostrarConfirmBajaModal(user)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FFF5F5] border border-[#FECACA] hover:bg-[#FEE2E2] text-[#DC2626] rounded-xl text-xs font-semibold shadow-2xs transition-all"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Eliminar</span>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <PaginationBar
          currentPage={paginaActual}
          totalPages={totalPaginas}
          pageSize={FILAS_POR_PAGINA}
          summaryLeft={
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#DF7B1B]" />
              <span>
                Eliminar una cuenta la remueve permanentemente del sistema. Tu propia cuenta activa
                está protegida.
              </span>
            </div>
          }
          onPageChange={setPaginaActual}
        />
      </div>
    </AdminLayout>
  );
};
