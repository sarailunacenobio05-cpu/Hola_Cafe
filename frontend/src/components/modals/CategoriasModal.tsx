import React, { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import Swal from 'sweetalert2';
import { CategoriaApiDTO, productoService } from '../../services/ProductoService';
import { ModalShell } from '../ui/ModalShell';
import manitaDudaImg from '../../img/ManitaDuda.jpg';
import manitaTiteImg from '../../img/ManitaTite.jpg';

interface CategoriasModalProps {
  isOpen: boolean;
  onClose: () => void;
  onChanged?: () => void;
}

export const CategoriasModal: React.FC<CategoriasModalProps> = ({
  isOpen,
  onClose,
  onChanged,
}) => {
  const [categorias, setCategorias] = useState<CategoriaApiDTO[]>([]);
  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const [editando, setEditando] = useState<CategoriaApiDTO | null>(null);
  const [nombre, setNombre] = useState('');
  const [nombreError, setNombreError] = useState('');

  const cargarCategorias = useCallback(async () => {
    setCargando(true);
    try {
      const lista = await productoService.listarCategorias();
      setCategorias(lista);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      cargarCategorias();
      setEditando(null);
      setNombre('');
      setNombreError('');
    }
  }, [isOpen, cargarCategorias]);

  const limpiarFormulario = () => {
    setEditando(null);
    setNombre('');
    setNombreError('');
  };

  const iniciarEdicion = (cat: CategoriaApiDTO) => {
    setEditando(cat);
    setNombre(cat.nombre);
    setNombreError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nombreLimpio = nombre.trim();
    if (nombreLimpio.length < 2) {
      setNombreError('El nombre debe tener al menos 2 caracteres.');
      return;
    }
    setNombreError('');
    setGuardando(true);
    try {
      const payload = { nombre: nombreLimpio };
      if (editando) {
        await productoService.actualizarCategoria(editando.id, payload);
      } else {
        await productoService.crearCategoria(payload);
      }
      await cargarCategorias();
      limpiarFormulario();
      onChanged?.();
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: editando ? 'Categoría actualizada' : 'Categoría creada',
        showConfirmButton: false,
        timer: 2200,
        background: '#FAF8F5',
        color: '#1E110A',
      });
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        'No se pudo guardar la categoría.';
      setNombreError(msg);
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminar = async (cat: CategoriaApiDTO) => {
    const confirm = await Swal.fire({
      imageUrl: manitaDudaImg,
      imageWidth: 130,
      imageHeight: 130,
      imageAlt: 'Manita duda',
      title: '¿Eliminar categoría?',
      html: `Se eliminará la categoría <strong>${cat.nombre}</strong> del menú.`,
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#DC2626',
      cancelButtonColor: '#786B63',
      reverseButtons: true,
      background: '#FFFFFF',
      color: '#1E110A',
      customClass: {
        popup: 'rounded-2xl shadow-xl border border-[#EFE6DA]',
        image: 'mx-auto mb-2 object-contain',
        title: 'text-[#1E110A] font-extrabold text-xl',
        confirmButton: 'rounded-xl px-5 py-2.5 font-bold',
        cancelButton: 'rounded-xl px-5 py-2.5 font-bold',
      },
    });

    if (!confirm.isConfirmed) return;

    try {
      await productoService.eliminarCategoria(cat.id);
      if (editando?.id === cat.id) {
        limpiarFormulario();
      }
      await cargarCategorias();
      onChanged?.();
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: 'Categoría eliminada',
        showConfirmButton: false,
        timer: 2200,
        background: '#FAF8F5',
        color: '#1E110A',
      });
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        'No se pudo eliminar la categoría porque tiene productos asociados.';
      Swal.fire({
        imageUrl: manitaTiteImg,
        imageWidth: 130,
        imageHeight: 130,
        imageAlt: 'Manita triste',
        title: 'No se pudo eliminar',
        text: msg,
        confirmButtonText: 'Entendido',
        confirmButtonColor: '#DF7B1B',
        background: '#FFFFFF',
        color: '#1E110A',
        customClass: {
          popup: 'rounded-2xl shadow-xl border border-[#EFE6DA]',
          image: 'mx-auto mb-2 object-contain',
          title: 'text-[#1E110A] font-extrabold text-xl',
          confirmButton: 'rounded-xl px-5 py-2.5 font-bold',
        },
      });
    }
  };

  return (
    <ModalShell
      isOpen={isOpen}
      title="Administrar categorías"
      subtitle="Agrega, edita o elimina las categorías del menú."
      onClose={onClose}
      maxWidthClass="max-w-lg"
    >
      <div className="p-4 sm:p-5 overflow-y-auto space-y-5">
        <form
          onSubmit={handleSubmit}
          className="bg-[#FAF8F5] border border-[#E5DCD3] rounded-2xl p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-black uppercase tracking-wider text-[#7B3F00]">
              {editando ? `Editando: ${editando.nombre}` : 'Nueva categoría'}
            </h4>
            {editando && (
              <button
                type="button"
                onClick={limpiarFormulario}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#8C7D73] hover:text-[#1E110A]"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancelar</span>
              </button>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#6E5A4E] mb-1">
              Nombre de la categoría *
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                placeholder="Ej. Bebidas Calientes"
                value={nombre}
                onChange={(e) => {
                  setNombre(e.target.value);
                  if (nombreError) setNombreError('');
                }}
                className="flex-1 px-3 py-2 bg-white border border-[#D5C7BA] rounded-xl text-xs font-semibold text-[#1E110A] focus:outline-none focus:border-[#DF7B1B]"
              />
              <button
                type="submit"
                disabled={guardando}
                className="px-4 py-2 bg-[#DF7B1B] hover:bg-[#C96910] disabled:opacity-60 text-white rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 shadow-xs transition-colors shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>
                  {guardando
                    ? 'Guardando...'
                    : editando
                      ? 'Guardar'
                      : 'Agregar'}
                </span>
              </button>
            </div>
            {nombreError && (
              <p className="text-[11px] text-[#DC2626] font-semibold mt-1">{nombreError}</p>
            )}
          </div>
        </form>

        <div className="border border-[#E5DCD3] rounded-2xl overflow-hidden">
          <div className="px-4 py-2.5 bg-[#FAF8F5] border-b border-[#E5DCD3] flex items-center justify-between">
            <span className="text-xs font-black text-[#1E110A]">
              Categorías registradas
            </span>
            <span className="text-[11px] font-bold text-[#8C7D73]">
              {categorias.length} total
            </span>
          </div>

          {cargando ? (
            <p className="p-6 text-center text-xs font-semibold text-[#8C7D73]">
              Cargando categorías...
            </p>
          ) : categorias.length === 0 ? (
            <p className="p-6 text-center text-xs font-semibold text-[#8C7D73]">
              No hay categorías registradas.
            </p>
          ) : (
            <div className="divide-y divide-[#F5EFEB] max-h-72 overflow-y-auto">
              {categorias.map((cat) => (
                <div
                  key={cat.id}
                  className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-amber-50/20"
                >
                  <p className="text-xs font-bold text-[#1E110A] truncate">{cat.nombre}</p>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => iniciarEdicion(cat)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-[#D5C7BA] hover:border-[#DF7B1B] hover:text-[#DF7B1B] text-[#231815] rounded-xl text-[11px] font-semibold transition-colors"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Editar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEliminar(cat)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-[#D5C7BA] hover:border-red-300 hover:bg-red-50 hover:text-red-700 text-[#7c6e65] rounded-xl text-[11px] font-semibold transition-colors"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Eliminar</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </ModalShell>
  );
};
