import React, { useEffect, useMemo, useState } from 'react';
import { Info, LayoutGrid, Users } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Mesa } from '../../models';
import { formatTableCodeFromNumber } from '../../utils/formatters';
import { ModalShell } from '../ui/ModalShell';

const CAPACITY_PRESETS = [2, 4, 6, 8];

export const MesaModal: React.FC = () => {
  const {
    isMesaModalOpen,
    mesaEditando,
    cerrarMesaModal,
    guardarMesa,
    tables,
    users,
  } = useApp();

  const meserosActivos = useMemo(
    () => users.filter((u) => u.role === 'Mesero' && u.status === 'ACTIVO'),
    [users],
  );

  const isEnServicio = Boolean(
    mesaEditando &&
      (Boolean(mesaEditando.currentOrder) ||
        (!Mesa.isStatusLibre(mesaEditando.status) && mesaEditando.status !== 'Reservada')),
  );

  const [numero, setNumero] = useState('1');
  const [numeroError, setNumeroError] = useState('');
  const [capacidad, setCapacidad] = useState('4');
  const [capacidadError, setCapacidadError] = useState('');
  const [estado, setEstado] = useState('Limpia / Disponible');
  const [meseroId, setMeseroId] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isMesaModalOpen) return;
    if (mesaEditando) {
      setNumero(String(mesaEditando.number));
      setCapacidad(String(mesaEditando.capacity || 4));
      setEstado(mesaEditando.status || 'Limpia / Disponible');
      setMeseroId(mesaEditando.waiterId || '');
    } else {
      const maxNum = tables.reduce((max, t) => Math.max(max, t.number || 0), 0);
      setNumero(String(maxNum + 1));
      setCapacidad('4');
      setEstado('Limpia / Disponible');
      setMeseroId('');
    }
    setNumeroError('');
    setCapacidadError('');
    setIsSaving(false);
  }, [isMesaModalOpen, mesaEditando, tables]);

  const validarNumero = (raw: string): string => {
    const val = Number(raw);
    if (!raw.trim() || !Number.isInteger(val)) {
      return 'Ingresa un número entero válido.';
    }
    if (val < 1 || val > 99) {
      return 'El número de mesa debe estar entre 1 y 99.';
    }
    if (!mesaEditando && tables.some((t) => t.number === val)) {
      return `La mesa ${val} ya está registrada.`;
    }
    return '';
  };

  const validarCapacidad = (raw: string): string => {
    const val = Number(raw);
    if (!raw.trim() || !Number.isInteger(val)) {
      return 'Ingresa una capacidad válida.';
    }
    if (val < 1 || val > 30) {
      return 'La capacidad debe estar entre 1 y 30 personas.';
    }
    return '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errNum = mesaEditando ? '' : validarNumero(numero);
    const errCap = validarCapacidad(capacidad);
    setNumeroError(errNum);
    setCapacidadError(errCap);
    if (errNum || errCap) return;

    setIsSaving(true);
    try {
      await guardarMesa({
        numero: mesaEditando ? mesaEditando.number : parseInt(numero, 10),
        capacidad: parseInt(capacidad, 10),
        estado: isEnServicio ? mesaEditando?.status : estado,
        meseroId: meseroId.trim() || null,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const parsedNumero = parseInt(numero, 10);
  const previewCode =
    mesaEditando?.id ||
    (Number.isInteger(parsedNumero) && parsedNumero >= 1 && parsedNumero <= 99
      ? formatTableCodeFromNumber(parsedNumero)
      : '');

  return (
    <ModalShell
      isOpen={isMesaModalOpen}
      title={mesaEditando ? `Editar ${mesaEditando.id}` : 'Agregar mesa'}
      subtitle={
        mesaEditando
          ? 'Actualiza la capacidad, estado o mesero asignado.'
          : 'Crea una nueva mesa para el salón y el comandero.'
      }
      onClose={cerrarMesaModal}
    >
      <form onSubmit={handleSubmit} noValidate className="p-5 overflow-y-auto space-y-4 text-xs flex-1">
        {!mesaEditando && (
          <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 flex items-start gap-3">
            <LayoutGrid className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-amber-900 text-xs">
                Código automático {previewCode ? `(${previewCode})` : ''}
              </p>
              <p className="text-[11px] text-amber-800 mt-0.5">
                Al agregar la mesa aparecerá en el mapa de mesas, el comandero y el selector de botones IoT.
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-bold text-stone-700 mb-1">
              Número de mesa <span className="text-red-500">*</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={99}
                value={numero}
                disabled={Boolean(mesaEditando)}
                onChange={(e) => {
                  setNumero(e.target.value);
                  setNumeroError(validarNumero(e.target.value));
                }}
                required
                placeholder="10"
                className={`flex-1 px-3 py-2 bg-stone-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/30 font-bold text-stone-900 ${
                  mesaEditando
                    ? 'opacity-65 cursor-not-allowed bg-stone-100 border-stone-200'
                    : numeroError
                      ? 'border-red-400 bg-red-50/40'
                      : 'border-stone-200'
                }`}
              />
              {previewCode && (
                <span className="px-2.5 py-2 rounded-xl bg-[#FAF8F5] border border-[#E5DCD3] font-mono font-black text-[#7B3F00] text-xs shrink-0">
                  {previewCode}
                </span>
              )}
            </div>
            {numeroError ? (
              <span className="text-[11px] text-red-600 font-semibold mt-1 block">{numeroError}</span>
            ) : mesaEditando ? (
              <span className="text-[10px] text-stone-400 mt-0.5 block">
                El número no cambia para conservar comandas y botones vinculados.
              </span>
            ) : null}
          </div>

          <div>
            <label className="block font-bold text-stone-700 mb-1">
              Capacidad (personas) <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              min={1}
              max={30}
              value={capacidad}
              onChange={(e) => {
                setCapacidad(e.target.value);
                setCapacidadError(validarCapacidad(e.target.value));
              }}
              required
              placeholder="4"
              className={`w-full px-3 py-2 bg-stone-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/30 font-bold text-stone-900 ${
                capacidadError ? 'border-red-400 bg-red-50/40' : 'border-stone-200'
              }`}
            />
            {capacidadError && (
              <span className="text-[11px] text-red-600 font-semibold mt-1 block">
                {capacidadError}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-bold text-stone-500 mr-1 inline-flex items-center gap-1">
            <Users className="w-3 h-3" />
            Rápido:
          </span>
          {CAPACITY_PRESETS.map((preset) => {
            const active = Number(capacidad) === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setCapacidad(String(preset));
                  setCapacidadError('');
                }}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors ${
                  active
                    ? 'bg-[#7B3F00] border-[#7B3F00] text-white'
                    : 'bg-[#FAF8F5] border-[#E5DCD3] text-[#5C4E45] hover:border-[#D5C7BA]'
                }`}
              >
                {preset} personas
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-bold text-stone-700 mb-1">Estado</label>
            <select
              value={isEnServicio ? mesaEditando?.status || estado : estado}
              disabled={isEnServicio}
              onChange={(e) => setEstado(e.target.value)}
              className={`w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:outline-none font-medium text-stone-800 ${
                isEnServicio ? 'opacity-65 cursor-not-allowed bg-stone-100' : ''
              }`}
            >
              {isEnServicio && mesaEditando ? (
                <option value={mesaEditando.status}>{mesaEditando.status}</option>
              ) : (
                <>
                  <option value="Limpia / Disponible">Limpia / Disponible</option>
                  <option value="Reservada">Reservada</option>
                </>
              )}
            </select>
            {isEnServicio && (
              <span className="text-[10px] text-[#DF7B1B] font-semibold mt-1 inline-flex items-center gap-1">
                <Info className="w-3 h-3 shrink-0" />
                Mesa en servicio; el estado cambia desde el comandero.
              </span>
            )}
          </div>

          <div>
            <label className="block font-bold text-stone-700 mb-1">Mesero asignado (opcional)</label>
            <select
              value={meseroId}
              onChange={(e) => setMeseroId(e.target.value)}
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:outline-none font-medium text-stone-800"
            >
              <option value="">Sin asignar</option>
              {meserosActivos.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="pt-4 border-t border-stone-100 flex items-center justify-between">
          <span className="text-[11px] text-stone-400">
            <span className="text-red-500 font-bold">*</span> Campos obligatorios
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={cerrarMesaModal}
              className="px-4 py-2 text-xs font-semibold text-stone-600 hover:text-stone-900 rounded-xl"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2 bg-[#D97706] hover:bg-[#B45309] disabled:opacity-60 text-white rounded-xl text-xs font-bold transition-all shadow-md active:scale-98"
            >
              {isSaving ? 'Guardando...' : mesaEditando ? 'Guardar cambios' : 'Agregar mesa'}
            </button>
          </div>
        </div>
      </form>
    </ModalShell>
  );
};
