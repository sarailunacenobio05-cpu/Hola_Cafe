import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { MenuItem } from '../../types';
import { validarPrecio, validarRequerido } from '../../utils/validaciones';
import { ModalShell } from '../ui/ModalShell';
import {
  CUSTOMIZABLE_PREFIX_REGEX,
  OpcionesPersonalizablesEditor,
} from './OpcionesPersonalizablesEditor';
import { Sparkles } from 'lucide-react';

const PRODUCT_CATEGORIES = [
  'Alimentos Salados',
  'Crepas y Waffles Dulces',
  'Mini Hotcakes',
  'Snacks y Botanas',
  'Bebidas Calientes',
  'Té',
  'Bebidas Frías',
  'Frappés',
  'Frappé Picoso',
  'Sodas Italianas',
  'Smoothies',
  'Skimos',
  'Licuados',
  'Algo Fresco',
  'Coctelería',
  'Otros',
];

export const ProductoModal: React.FC = () => {
  const {
    isProductoModalOpen,
    cerrarProductModal,
    productoEditando,
    guardarProducto,
    menuItems,
  } = useApp();

  const availableCategories = useMemo(
    () =>
      Array.from(
        new Set([
          ...PRODUCT_CATEGORIES,
          ...menuItems.map((m) => (m.category || '').trim()).filter(Boolean),
        ]),
      ),
    [menuItems],
  );

  const [name, setName] = useState('');
  const [nameError, setNameError] = useState('');
  const [category, setCategory] = useState('Bebidas Frías');
  const [description, setDescription] = useState('');
  const [descriptionError, setDescriptionError] = useState('');
  const [price, setPrice] = useState('70.00');
  const [priceError, setPriceError] = useState('');
  const [status, setStatus] = useState<MenuItem['status']>('DISPONIBLE');
  const [options, setOptions] = useState<string[]>([]);
  const [newOptionInput, setNewOptionInput] = useState('');
  const [allowKitchenNotes, setAllowKitchenNotes] = useState(true);
  const [modoPersonalizable, setModoPersonalizable] = useState(false);

  const detectarPersonalizable = (
    prodName: string,
    prodCat: string,
    prodOpts: string[],
  ): boolean => {
    const n = (prodName || '').toLowerCase();
    const c = (prodCat || '').toLowerCase();
    if (prodOpts.some((o) => CUSTOMIZABLE_PREFIX_REGEX.test((o || '').trim()))) return true;
    if (c === 'crepas y waffles dulces' || c === 'mini hotcakes') return true;
    return n.includes('waffle dulce') || n.includes('crepa dulce') || n.includes('hotcake');
  };

  useEffect(() => {
    if (productoEditando) {
      const cat = productoEditando.category || 'Bebidas Frías';
      const opts = productoEditando.options || [];
      setName(productoEditando.name);
      setCategory(cat);
      setDescription(productoEditando.description);
      setPrice(productoEditando.price.toString());
      setStatus(productoEditando.status);
      setOptions(opts);
      setAllowKitchenNotes(productoEditando.allowKitchenNotes ?? true);
      setModoPersonalizable(detectarPersonalizable(productoEditando.name, cat, opts));
    } else {
      setName('');
      setCategory('Bebidas Frías');
      setDescription('');
      setPrice('');
      setStatus('DISPONIBLE');
      setOptions([]);
      setAllowKitchenNotes(true);
      setModoPersonalizable(false);
    }
    setNewOptionInput('');
    setNameError('');
    setDescriptionError('');
    setPriceError('');
  }, [productoEditando, isProductoModalOpen]);

  const handleAddOption = () => {
    const nuevas = newOptionInput
      .split(',')
      .map((s) => s.trim())
      .filter((s) => Boolean(s) && !options.includes(s));
    if (nuevas.length > 0) {
      setOptions([...options, ...nuevas]);
      setNewOptionInput('');
    }
  };

  const handleRemoveOption = (opt: string) => {
    setOptions(options.filter((o) => o !== opt));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errName = validarRequerido(name, 'nombre del producto');
    const errDesc = validarRequerido(description, 'descripción');
    const errPrice = validarPrecio(price);
    setNameError(errName);
    setDescriptionError(errDesc);
    setPriceError(errPrice);
    if (errName || errDesc || errPrice) return;

    const pendientes = newOptionInput
      .split(',')
      .map((s) => s.trim())
      .filter((s) => Boolean(s) && !options.includes(s));

    guardarProducto({
      name: name.trim(),
      category,
      description: description.trim(),
      price: parseFloat(price) || 0,
      status,
      options: [...options, ...pendientes],
      allowKitchenNotes,
    });
  };

  const esMiniHotcakes =
    name.toLowerCase().includes('hotcake') || category.toLowerCase() === 'mini hotcakes';

  return (
    <ModalShell
      isOpen={isProductoModalOpen}
      title={productoEditando ? 'Editar producto' : 'Nuevo producto'}
      subtitle={
        productoEditando
          ? 'Modifica los datos del platillo o bebida'
          : 'Agrega un producto al menú'
      }
      maxWidthClass={modoPersonalizable ? 'max-w-xl' : 'max-w-lg'}
      onClose={cerrarProductModal}
    >
      <form onSubmit={handleSubmit} noValidate className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs flex-1">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-bold text-stone-700 mb-1">
              Nombre del producto <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                const val = e.target.value;
                setName(val);
                setNameError(validarRequerido(val, 'nombre del producto'));
              }}
              required
              placeholder="Ej. Cold Brew"
              className={`w-full px-3 py-2 bg-stone-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/30 font-medium ${
                nameError ? 'border-red-400 bg-red-50/40' : 'border-stone-200'
              }`}
            />
            {nameError && (
              <span className="text-xs text-red-600 font-semibold mt-1 block">{nameError}</span>
            )}
          </div>

          <div>
            <label className="block font-bold text-stone-700 mb-1">
              Categoría <span className="text-red-500">*</span>
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:outline-none font-medium text-stone-800"
            >
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block font-bold text-stone-700 mb-1">
            Descripción <span className="text-red-500">*</span>
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => {
              const val = e.target.value;
              setDescription(val);
              setDescriptionError(validarRequerido(val, 'descripción'));
            }}
            required
            placeholder="Descripción de ingredientes y sabor..."
            className={`w-full px-3 py-2 bg-stone-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/30 font-medium resize-none ${
              descriptionError ? 'border-red-400 bg-red-50/40' : 'border-stone-200'
            }`}
          />
          {descriptionError && (
            <span className="text-xs text-red-600 font-semibold mt-1 block">
              {descriptionError}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-bold text-stone-700 mb-1">
              Precio (MXN) <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              step="0.5"
              value={price}
              onChange={(e) => {
                const val = e.target.value;
                setPrice(val);
                setPriceError(validarPrecio(val));
              }}
              required
              placeholder="70.00"
              className={`w-full px-3 py-2 bg-stone-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/30 font-bold text-stone-900 ${
                priceError ? 'border-red-400 bg-red-50/40' : 'border-stone-200'
              }`}
            />
            {priceError && (
              <span className="text-xs text-red-600 font-semibold mt-1 block">{priceError}</span>
            )}
          </div>

          <div>
            <label className="block font-bold text-stone-700 mb-1">
              Disponibilidad <span className="text-red-500">*</span>
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as MenuItem['status'])}
              className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl focus:outline-none font-medium text-stone-800"
            >
              <option value="DISPONIBLE">Disponible</option>
              <option value="AGOTADO">Agotado</option>
              <option value="OCULTO">Oculto</option>
            </select>
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="block font-bold text-stone-700">
              Opciones o variantes (opcional)
            </label>
            <button
              type="button"
              onClick={() => setModoPersonalizable((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors ${
                modoPersonalizable
                  ? 'bg-[#FFF7ED] border-[#DF7B1B] text-[#7B3F00]'
                  : 'bg-stone-50 border-stone-200 text-stone-600 hover:text-stone-900'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              <span>
                {modoPersonalizable ? 'Vista simple' : 'Modo personalizable (Base / Topping / Extra)'}
              </span>
            </button>
          </div>

          {modoPersonalizable ? (
            <OpcionesPersonalizablesEditor
              options={options}
              onChange={setOptions}
              showFlavorsTab={!esMiniHotcakes}
            />
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              {options.map((opt) => (
                <span
                  key={opt}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-100 text-stone-800 font-semibold text-xs border border-stone-200"
                >
                  {opt}
                  <button
                    type="button"
                    onClick={() => handleRemoveOption(opt)}
                    className="text-stone-400 hover:text-stone-700 font-bold ml-1"
                  >
                    ×
                  </button>
                </span>
              ))}

              <div className="inline-flex items-center gap-1 w-full sm:w-auto">
                <input
                  type="text"
                  value={newOptionInput}
                  onChange={(e) => setNewOptionInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddOption();
                    }
                  }}
                  placeholder="Ej. Vainilla, Natural..."
                  className="flex-1 sm:w-44 px-2.5 py-1.5 bg-stone-50 border border-dashed border-stone-300 rounded-lg text-xs focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddOption}
                  className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold rounded-lg border border-amber-200 text-xs shrink-0"
                >
                  + Agregar
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="pt-2">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={allowKitchenNotes}
              onChange={(e) => setAllowKitchenNotes(e.target.checked)}
              className="w-4 h-4 text-amber-600 rounded focus:ring-amber-500"
            />
            <span className="text-xs font-semibold text-stone-700">
              Permitir especificaciones para cocina (sin cebolla, término, etc.)
            </span>
          </label>
        </div>

        <div className="pt-4 border-t border-stone-100 flex items-center justify-between">
          <span className="text-[11px] text-stone-400">
            <span className="text-red-500 font-bold">*</span> Campos obligatorios
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={cerrarProductModal}
              className="px-4 py-2 text-xs font-semibold text-stone-600 hover:text-stone-900 rounded-xl"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-[#D97706] hover:bg-[#B45309] text-white rounded-xl text-xs font-bold transition-all shadow-md active:scale-98"
            >
              Guardar producto
            </button>
          </div>
        </div>
      </form>
    </ModalShell>
  );
};
