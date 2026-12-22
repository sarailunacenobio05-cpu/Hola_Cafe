import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { productoService } from '../../services';
import { MenuItem } from '../../types';
import { validarPrecio, validarRequerido } from '../../utils/validaciones';
import {
  extractOptionExtraPrice,
  formatOptionExtraTag,
  formatOptionWithExtraPrice,
  stripOptionExtraPrice,
} from '../../utils/formatters';
import { ModalShell } from '../ui/ModalShell';
import {
  CUSTOMIZABLE_PREFIX_REGEX,
  OpcionesPersonalizablesEditor,
} from './OpcionesPersonalizablesEditor';
import { Plus, Sparkles } from 'lucide-react';

const PRODUCT_CATEGORIES = [
  'Alimentos Salados',
  'Hamburguesas',
  'Hot-Dogs',
  'Ensaladas',
  'Crepas y Waffles',
  'Crepas Saladas',
  'Postres',
  'Mini Hotcakes',
  'Café',
  'Té',
  'Infusión Fría',
  'Tisanas',
  'Frappés',
  'Frappés Especiales',
  'Chamoyadas',
  'Sodas Italianas',
  'Smoothies',
  'Skimos',
  'Licuados',
  'Refresh',
  'Coctelería',
  'Cervezas',
  'Refrescos',
];

export const ProductoModal: React.FC = () => {
  const {
    isProductoModalOpen,
    cerrarProductModal,
    productoEditando,
    guardarProducto,
    menuItems,
  } = useApp();

  const [categoriasApi, setCategoriasApi] = useState<string[]>([]);

  useEffect(() => {
    if (!isProductoModalOpen) return;
    productoService
      .listarCategorias()
      .then((lista) => setCategoriasApi(lista.map((c) => (c.nombre || '').trim()).filter(Boolean)))
      .catch(() => {});
  }, [isProductoModalOpen]);

  const availableCategories = useMemo(
    () =>
      Array.from(
        new Set([
          ...(categoriasApi.length > 0 ? categoriasApi : PRODUCT_CATEGORIES),
          ...menuItems.map((m) => (m.category || '').trim()).filter(Boolean),
        ]),
      ),
    [categoriasApi, menuItems],
  );

  const [name, setName] = useState('');
  const [nameError, setNameError] = useState('');
  const [category, setCategory] = useState('Café');
  const [description, setDescription] = useState('');
  const [descriptionError, setDescriptionError] = useState('');
  const [price, setPrice] = useState('70.00');
  const [priceError, setPriceError] = useState('');
  const [status, setStatus] = useState<MenuItem['status']>('DISPONIBLE');
  const [options, setOptions] = useState<string[]>([]);
  const [newOptionInput, setNewOptionInput] = useState('');
  const [newOptionPrice, setNewOptionPrice] = useState('');
  const [variantPriceMode, setVariantPriceMode] = useState<'final' | 'extra'>('final');
  const [variantError, setVariantError] = useState('');
  const [allowKitchenNotes, setAllowKitchenNotes] = useState(true);
  const [modoPersonalizable, setModoPersonalizable] = useState(false);

  const parsedBasePrice = Math.max(0, parseFloat(price) || 0);

  const detectarPersonalizable = (
    prodName: string,
    prodCat: string,
    prodOpts: string[],
  ): boolean => {
    const n = (prodName || '').toLowerCase();
    const c = (prodCat || '').toLowerCase();
    if (prodOpts.some((o) => CUSTOMIZABLE_PREFIX_REGEX.test((o || '').trim()))) return true;
    if (c === 'mini hotcakes') return true;
    return n.includes('waffle dulce') || n.includes('crepa dulce') || n.includes('hotcake');
  };

  useEffect(() => {
    const defaultCategory = availableCategories[0] || 'Café';
    if (productoEditando) {
      const cat = productoEditando.category || defaultCategory;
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
      setCategory(defaultCategory);
      setDescription('');
      setPrice('');
      setStatus('DISPONIBLE');
      setOptions([]);
      setAllowKitchenNotes(true);
      setModoPersonalizable(false);
    }
    setNewOptionInput('');
    setNewOptionPrice('');
    setVariantPriceMode('final');
    setVariantError('');
    setNameError('');
    setDescriptionError('');
    setPriceError('');
  }, [productoEditando, isProductoModalOpen, availableCategories]);

  const buildVariantEntry = (
    rawName: string,
    rawPrice: string,
  ): { entry?: string; error?: string } => {
    const cleanName = stripOptionExtraPrice(rawName);
    if (!cleanName) return {};

    if (rawPrice.trim() === '') {
      const embeddedExtra = extractOptionExtraPrice(rawName);
      return { entry: formatOptionWithExtraPrice(cleanName, embeddedExtra) };
    }

    const val = parseFloat(rawPrice);
    if (!Number.isFinite(val) || val < 0) {
      return { error: 'Ingresa un precio válido mayor o igual a 0.' };
    }

    if (variantPriceMode === 'final') {
      if (val < parsedBasePrice) {
        return {
          error: `El precio de la variante no puede ser menor al precio base ($${parsedBasePrice.toFixed(
            2,
          )}). Ajusta primero el precio base o usa un precio mayor.`,
        };
      }
      const extra = Number((val - parsedBasePrice).toFixed(2));
      return { entry: formatOptionWithExtraPrice(cleanName, extra) };
    }

    const extra = Number(val.toFixed(2));
    return { entry: formatOptionWithExtraPrice(cleanName, extra) };
  };

  const mergeVariantEntries = (
    baseList: string[],
    rawInput: string,
    rawPrice: string,
  ): { nextList?: string[]; error?: string } => {
    const segmentos = rawInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (segmentos.length === 0) return { nextList: baseList };

    const next = [...baseList];
    for (const seg of segmentos) {
      const res = buildVariantEntry(seg, rawPrice);
      if (res.error) return { error: res.error };
      if (!res.entry) continue;
      const key = stripOptionExtraPrice(res.entry).toLowerCase();
      const idx = next.findIndex((o) => stripOptionExtraPrice(o).toLowerCase() === key);
      if (idx >= 0) {
        next[idx] = res.entry;
      } else {
        next.push(res.entry);
      }
    }
    return { nextList: next };
  };

  const handleAddOption = () => {
    if (!newOptionInput.trim()) {
      setVariantError('Escribe el nombre de la variante.');
      return;
    }
    const { nextList, error } = mergeVariantEntries(options, newOptionInput, newOptionPrice);
    if (error) {
      setVariantError(error);
      return;
    }
    if (nextList) {
      setOptions(nextList);
    }
    setNewOptionInput('');
    setNewOptionPrice('');
    setVariantError('');
  };

  const handleUpdateOptionPrice = (oldOpt: string, rawVal: string) => {
    const cleanName = stripOptionExtraPrice(oldOpt);
    const num = rawVal.trim() === '' ? 0 : parseFloat(rawVal);
    const safeVal = Number.isFinite(num) ? num : 0;
    const extra =
      variantPriceMode === 'final'
        ? Math.max(0, Number((safeVal - parsedBasePrice).toFixed(2)))
        : Math.max(0, Number(safeVal.toFixed(2)));
    const formatted = formatOptionWithExtraPrice(cleanName, extra);
    setOptions((prev) => prev.map((o) => (o === oldOpt ? formatted : o)));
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

    let finalOptions = options;
    if (!modoPersonalizable && newOptionInput.trim()) {
      const { nextList, error } = mergeVariantEntries(options, newOptionInput, newOptionPrice);
      if (error) {
        setVariantError(error);
        return;
      }
      if (nextList) finalOptions = nextList;
    }

    guardarProducto({
      name: name.trim(),
      category,
      description: description.trim(),
      price: parseFloat(price) || 0,
      status,
      options: finalOptions,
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
              className={`w-full px-3 py-2 bg-stone-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/30 font-medium ${nameError ? 'border-red-400 bg-red-50/40' : 'border-stone-200'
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
            className={`w-full px-3 py-2 bg-stone-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/30 font-medium resize-none ${descriptionError ? 'border-red-400 bg-red-50/40' : 'border-stone-200'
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
              className={`w-full px-3 py-2 bg-stone-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/30 font-bold text-stone-900 ${priceError ? 'border-red-400 bg-red-50/40' : 'border-stone-200'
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
              Variantes con precio (opcional)
            </label>
            <button
              type="button"
              onClick={() => {
                setModoPersonalizable((v) => !v);
                setVariantError('');
              }}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors ${modoPersonalizable
                ? 'bg-[#FFF7ED] border-[#DF7B1B] text-[#7B3F00]'
                : 'bg-stone-50 border-stone-200 text-stone-600 hover:text-stone-900'
                }`}
            >
              <Sparkles className="w-3 h-3" />
              <span>
                {modoPersonalizable
                  ? 'Cambiar a variantes con precio'
                  : 'Modo armar pedido (Base / Fruta / Topping / Extra)'}
              </span>
            </button>
          </div>

          {modoPersonalizable ? (
            <OpcionesPersonalizablesEditor
              options={options}
              onChange={setOptions}
              showFlavorsTab={!esMiniHotcakes}
              basePrice={parsedBasePrice}
            />
          ) : (
            <div className="rounded-xl border border-[#E5DCD3] bg-[#FAF8F5] p-3 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] text-[#6E5A4E] font-medium">
                  Agrega variantes con su precio individual (ej. Chico $55, Grande $70, Jarra $300 o
                  Leche de avena +$10).
                </p>
                <div className="inline-flex items-center p-0.5 bg-white border border-[#E5DCD3] rounded-lg shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setVariantPriceMode('final');
                      setVariantError('');
                    }}
                    className={`px-2 py-1 rounded-md text-[10px] font-extrabold transition-all ${
                      variantPriceMode === 'final'
                        ? 'bg-[#7B3F00] text-white'
                        : 'text-[#6E5A4E] hover:text-[#1E110A]'
                    }`}
                  >
                    $ Precio final
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setVariantPriceMode('extra');
                      setVariantError('');
                    }}
                    className={`px-2 py-1 rounded-md text-[10px] font-extrabold transition-all ${
                      variantPriceMode === 'extra'
                        ? 'bg-[#7B3F00] text-white'
                        : 'text-[#6E5A4E] hover:text-[#1E110A]'
                    }`}
                  >
                    +$ Extra sobre base
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5">
                <input
                  type="text"
                  value={newOptionInput}
                  onChange={(e) => {
                    setNewOptionInput(e.target.value);
                    if (variantError) setVariantError('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddOption();
                    }
                  }}
                  placeholder="Ej. Grande, Jarra, Leche de avena..."
                  className="flex-1 px-3 py-1.5 bg-white border border-dashed border-[#D5C7BA] rounded-lg text-xs text-[#1E110A] focus:outline-none focus:border-[#DF7B1B]"
                />
                <div className="relative flex items-center sm:w-32 shrink-0">
                  <span className="absolute left-2.5 text-[11px] font-bold text-[#8C7D73] pointer-events-none">
                    {variantPriceMode === 'final' ? '$' : '+$'}
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={newOptionPrice}
                    onChange={(e) => {
                      setNewOptionPrice(e.target.value);
                      if (variantError) setVariantError('');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddOption();
                      }
                    }}
                    placeholder={
                      variantPriceMode === 'final' ? parsedBasePrice.toFixed(2) : '0.00'
                    }
                    aria-label="Precio de la variante"
                    className={`w-full ${
                      variantPriceMode === 'final' ? 'pl-6' : 'pl-7'
                    } pr-2 py-1.5 bg-white border border-dashed border-[#D5C7BA] rounded-lg text-xs font-bold text-[#1E110A] focus:outline-none focus:border-[#DF7B1B]`}
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddOption}
                  className="px-3 py-1.5 bg-[#FFF7ED] hover:bg-[#FFEDD5] text-[#7B3F00] font-bold rounded-lg border border-[#FDBA74] text-xs inline-flex items-center justify-center gap-1 shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar</span>
                </button>
              </div>

              {variantError && (
                <p className="text-[11px] text-red-600 font-semibold">{variantError}</p>
              )}

              {!variantError && newOptionInput.trim() && (() => {
                const preview = buildVariantEntry(newOptionInput.split(',')[0], newOptionPrice);
                if (preview.error || !preview.entry) return null;
                const prevExtra = extractOptionExtraPrice(preview.entry);
                const prevTotal = Number((parsedBasePrice + prevExtra).toFixed(2));
                return (
                  <p className="text-[11px] text-[#059669] font-semibold">
                    Precio en comanda: ${prevTotal.toFixed(2)} MXN
                    {prevExtra > 0
                      ? ` (+$${formatOptionExtraTag(prevExtra)} sobre base)`
                      : ' (precio base)'}
                  </p>
                );
              })()}

              {options.length > 0 && (
                <div className="bg-white border border-[#E5DCD3] rounded-xl divide-y divide-[#F5EFEB] overflow-hidden">
                  {options.map((opt) => {
                    const cleanName = stripOptionExtraPrice(opt);
                    const optExtra = extractOptionExtraPrice(opt);
                    const optTotal = Number((parsedBasePrice + optExtra).toFixed(2));
                    return (
                      <div
                        key={opt}
                        className="px-3 py-2 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span className="font-bold text-[#1E110A] truncate">{cleanName}</span>
                          <span
                            className={`text-[10px] font-black px-1.5 py-0.5 rounded-md shrink-0 ${
                              optExtra > 0
                                ? 'bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]'
                                : 'bg-stone-100 text-stone-600 border border-stone-200'
                            }`}
                          >
                            {optExtra > 0 ? `+$${formatOptionExtraTag(optExtra)}` : 'Base'}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <div className="relative flex items-center w-24">
                            <span className="absolute left-2 text-[10px] font-bold text-[#8C7D73] pointer-events-none">
                              {variantPriceMode === 'final' ? '$' : '+$'}
                            </span>
                            <input
                              type="number"
                              min={variantPriceMode === 'final' ? parsedBasePrice : 0}
                              step="0.5"
                              value={variantPriceMode === 'final' ? optTotal : optExtra}
                              onChange={(e) => handleUpdateOptionPrice(opt, e.target.value)}
                              aria-label={`Precio de ${cleanName}`}
                              className={`w-full ${
                                variantPriceMode === 'final' ? 'pl-5' : 'pl-6'
                              } pr-1.5 py-1 bg-[#FAF8F5] border border-[#D5C7BA] rounded-lg text-[11px] font-bold text-[#1E110A] focus:outline-none focus:border-[#DF7B1B] text-right`}
                            />
                          </div>
                          <span className="text-[11px] font-black text-[#7B3F00] min-w-[54px] text-right">
                            =${optTotal.toFixed(2)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveOption(opt)}
                            aria-label={`Quitar ${cleanName}`}
                            className="text-stone-400 hover:text-red-600 font-bold px-1 text-sm leading-none"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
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
