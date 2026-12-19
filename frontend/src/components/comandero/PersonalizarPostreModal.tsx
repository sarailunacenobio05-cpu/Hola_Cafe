import React, { useEffect, useMemo, useState } from 'react';
import { Check, Plus, Sparkles, X } from 'lucide-react';
import { MenuItem } from '../../types';
import {
  calculateDiscountedPrice,
  extractOptionExtraPrice,
  formatOptionExtraTag,
  hasExplicitOptionPrice,
  stripOptionExtraPrice,
} from '../../utils/formatters';

const LEGACY_EXTRA_PRICE = 5;

function getExtraItemPrice(raw: string): number {
  return hasExplicitOptionPrice(raw) ? extractOptionExtraPrice(raw) : LEGACY_EXTRA_PRICE;
}

function formatOptionLabel(raw: string, fallbackExtra?: number): string {
  const clean = stripOptionExtraPrice(raw);
  const extra =
    fallbackExtra !== undefined ? fallbackExtra : extractOptionExtraPrice(raw);
  if (extra > 0) {
    return `${clean} (+$${formatOptionExtraTag(extra)})`;
  }
  return clean;
}

const DEFAULT_BASES = [
  'Nutella',
  'Maple',
  'Cajeta',
  'Lechera',
  'Mermelada casera',
  'Chocolate blanco',
];

const DEFAULT_FRUTAS = ['Fresa', 'Uva', 'Plátano', 'Manzana'];

const DEFAULT_TOPPINGS = [
  'Nuez',
  'Almendra',
  'Lotus',
  'Chispas de chocolate',
  'Chips Ahoy',
  'Chocorrol',
];

function extractPrefixed(options: string[] | undefined, prefix: string): string[] {
  if (!Array.isArray(options)) return [];
  const lower = prefix.toLowerCase();
  return options
    .filter((o) => o.toLowerCase().startsWith(lower))
    .map((o) => o.slice(prefix.length).trim())
    .filter(Boolean);
}

export function esProductoPersonalizable(product: MenuItem): boolean {
  const opts = product.options || [];
  return opts.some((o) => /^(Base:|Fruta:|Topping:|Extra:|Sabor:)/i.test(o.trim()));
}

interface PersonalizarPostreModalProps {
  product: MenuItem | null;
  onClose: () => void;
  onConfirm: (resumenOpciones: string, extraPrice: number) => void;
}

export const PersonalizarPostreModal: React.FC<PersonalizarPostreModalProps> = ({
  product,
  onClose,
  onConfirm,
}) => {
  const parsed = useMemo(() => {
    const opts = product?.options || [];
    const sabores = extractPrefixed(opts, 'Sabor:');
    const bases = extractPrefixed(opts, 'Base:');
    const frutas = extractPrefixed(opts, 'Fruta:');
    const toppings = extractPrefixed(opts, 'Topping:');
    const extras = extractPrefixed(opts, 'Extra:');
    return {
      sabores,
      bases: bases.length > 0 ? bases : DEFAULT_BASES,
      frutas: frutas.length > 0 ? frutas : DEFAULT_FRUTAS,
      toppings: toppings.length > 0 ? toppings : DEFAULT_TOPPINGS,
      extras: extras.length > 0 ? extras : toppings.length > 0 ? toppings : DEFAULT_TOPPINGS,
    };
  }, [product]);

  const tieneSaboresCasa = parsed.sabores.length > 0;
  const esMiniHotcakes = useMemo(
    () => Boolean(product?.name.toLowerCase().includes('hotcake')),
    [product],
  );

  const [modo, setModo] = useState<'sabor' | 'libre'>('sabor');
  const [saborSeleccionado, setSaborSeleccionado] = useState<string>('');
  const [selectedBases, setSelectedBases] = useState<string[]>([]);
  const [selectedFrutas, setSelectedFrutas] = useState<string[]>([]);
  const [selectedToppings, setSelectedToppings] = useState<string[]>([]);
  const [selectedExtras, setSelectedExtras] = useState<string[]>([]);

  useEffect(() => {
    if (!product) return;
    setModo(tieneSaboresCasa ? 'sabor' : 'libre');
    setSaborSeleccionado(parsed.sabores[0] || '');
    setSelectedBases(parsed.bases[0] ? [parsed.bases[0]] : []);
    setSelectedFrutas(esMiniHotcakes && parsed.frutas[0] ? [parsed.frutas[0]] : []);
    setSelectedToppings(esMiniHotcakes && parsed.toppings[0] ? [parsed.toppings[0]] : []);
    setSelectedExtras([]);
  }, [product, tieneSaboresCasa, esMiniHotcakes, parsed]);

  if (!product) return null;

  const toggleItem = (list: string[], setList: React.Dispatch<React.SetStateAction<string[]>>, val: string, single = false) => {
    if (single) {
      setList([val]);
      return;
    }
    setList((prev) => (prev.includes(val) ? prev.filter((x) => x !== val) : [...prev, val]));
  };

  const selectionExtra =
    tieneSaboresCasa && modo === 'sabor'
      ? extractOptionExtraPrice(saborSeleccionado)
      : [...selectedBases, ...selectedFrutas, ...selectedToppings].reduce(
          (sum, item) => sum + extractOptionExtraPrice(item),
          0,
        );
  const extrasOnlyCost = selectedExtras.reduce((sum, item) => sum + getExtraItemPrice(item), 0);
  const extraCost = Number((selectionExtra + extrasOnlyCost).toFixed(2));
  const baseDiscounted = calculateDiscountedPrice(product.price, product.discountPercent);
  const totalUnitario = calculateDiscountedPrice(product.price + extraCost, product.discountPercent);

  const buildSummary = (): string => {
    const parts: string[] = [];
    if (tieneSaboresCasa && modo === 'sabor') {
      parts.push(`Sabor: ${formatOptionLabel(saborSeleccionado || parsed.sabores[0])}`);
    } else {
      if (selectedBases.length > 0) {
        parts.push(`Base: ${selectedBases.map((b) => formatOptionLabel(b)).join(', ')}`);
      }
      if (selectedFrutas.length > 0) {
        parts.push(`Fruta: ${selectedFrutas.map((f) => formatOptionLabel(f)).join(', ')}`);
      }
      if (selectedToppings.length > 0) {
        parts.push(`Topping: ${selectedToppings.map((t) => formatOptionLabel(t)).join(', ')}`);
      }
      if (parts.length === 0) parts.push('Al gusto (sin ingredientes seleccionados)');
    }
    if (selectedExtras.length > 0) {
      const cleanExtras = selectedExtras.map((e) => stripOptionExtraPrice(e)).join(', ');
      if (extrasOnlyCost > 0) {
        parts.push(`Extras (+$${formatOptionExtraTag(extrasOnlyCost)}): ${cleanExtras}`);
      } else {
        parts.push(`Extras: ${cleanExtras}`);
      }
    }
    return parts.join(' · ');
  };

  const puedeConfirmar =
    modo === 'sabor'
      ? Boolean(saborSeleccionado || parsed.sabores.length === 0)
      : selectedBases.length > 0 || selectedFrutas.length > 0 || selectedToppings.length > 0;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-xl rounded-2xl border border-[#E5DCD3] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-5 py-4 bg-[#3E2723] text-white flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#FBBF24]" />
              <h3 className="text-base font-black tracking-tight">{product.name}</h3>
            </div>
            <p className="text-[11px] text-[#E7D7CE] mt-0.5">{product.description}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {tieneSaboresCasa && (
            <div className="grid grid-cols-2 gap-2 p-1 bg-[#FAF8F5] border border-[#E5DCD3] rounded-xl">
              <button
                type="button"
                onClick={() => setModo('sabor')}
                className={`py-2 px-3 rounded-lg text-xs font-extrabold transition-all ${
                  modo === 'sabor'
                    ? 'bg-[#7B3F00] text-white shadow-xs'
                    : 'text-[#6E5A4E] hover:text-[#1E110A]'
                }`}
              >
                Sabor de la casa
              </button>
              <button
                type="button"
                onClick={() => setModo('libre')}
                className={`py-2 px-3 rounded-lg text-xs font-extrabold transition-all ${
                  modo === 'libre'
                    ? 'bg-[#7B3F00] text-white shadow-xs'
                    : 'text-[#6E5A4E] hover:text-[#1E110A]'
                }`}
              >
                Arma al gusto (libre)
              </button>
            </div>
          )}

          {tieneSaboresCasa && modo === 'sabor' ? (
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-[#7B3F00] mb-2">
                Elige un sabor
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {parsed.sabores.map((sabor) => {
                  const active = saborSeleccionado === sabor;
                  return (
                    <button
                      type="button"
                      key={sabor}
                      onClick={() => setSaborSeleccionado(sabor)}
                      className={`text-left px-3 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 transition-all ${
                        active
                          ? 'bg-[#FFF7ED] border-[#DF7B1B] text-[#7B3F00]'
                          : 'bg-white border-[#E5DCD3] text-[#1E110A] hover:bg-[#FAF8F5]'
                      }`}
                    >
                      <span>{formatOptionLabel(sabor)}</span>
                      {active && <Check className="w-4 h-4 text-[#DF7B1B] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-black uppercase tracking-wider text-[#7B3F00]">
                    Base {!esMiniHotcakes && <span className="text-[10px] font-semibold normal-case text-[#8C7D73]">(puedes elegir varias)</span>}
                  </h4>
                  <span className="text-[10px] font-bold text-[#8C7D73]">
                    {esMiniHotcakes ? 'Elige 1 incluida' : 'Selección libre'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {parsed.bases.map((base) => {
                    const active = selectedBases.includes(base);
                    return (
                      <button
                        type="button"
                        key={base}
                        onClick={() => toggleItem(selectedBases, setSelectedBases, base, esMiniHotcakes)}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all ${
                          active
                            ? 'bg-[#7B3F00] border-[#7B3F00] text-white'
                            : 'bg-[#FAF8F5] border-[#E5DCD3] text-[#1E110A] hover:border-[#D5C7BA]'
                        }`}
                      >
                        {formatOptionLabel(base)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-black uppercase tracking-wider text-[#7B3F00]">
                    Fruta
                  </h4>
                  <span className="text-[10px] font-bold text-[#8C7D73]">
                    {esMiniHotcakes ? 'Elige 1 incluida' : 'Selección libre'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {parsed.frutas.map((fruta) => {
                    const active = selectedFrutas.includes(fruta);
                    return (
                      <button
                        type="button"
                        key={fruta}
                        onClick={() => toggleItem(selectedFrutas, setSelectedFrutas, fruta, esMiniHotcakes)}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all ${
                          active
                            ? 'bg-[#DF7B1B] border-[#DF7B1B] text-white'
                            : 'bg-[#FAF8F5] border-[#E5DCD3] text-[#1E110A] hover:border-[#D5C7BA]'
                        }`}
                      >
                        {formatOptionLabel(fruta)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-black uppercase tracking-wider text-[#7B3F00]">
                    Topping
                  </h4>
                  <span className="text-[10px] font-bold text-[#8C7D73]">
                    {esMiniHotcakes ? 'Elige 1 incluido' : 'Selección libre'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {parsed.toppings.map((top) => {
                    const active = selectedToppings.includes(top);
                    return (
                      <button
                        type="button"
                        key={top}
                        onClick={() => toggleItem(selectedToppings, setSelectedToppings, top, esMiniHotcakes)}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all ${
                          active
                            ? 'bg-[#3E2723] border-[#3E2723] text-white'
                            : 'bg-[#FAF8F5] border-[#E5DCD3] text-[#1E110A] hover:border-[#D5C7BA]'
                        }`}
                      >
                        {formatOptionLabel(top)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-[#EFE6DA]">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-black uppercase tracking-wider text-[#059669]">
                Extras opcionales
              </h4>
              {selectedExtras.length > 0 && (
                <span className="text-[11px] font-extrabold text-[#059669]">
                  +{selectedExtras.length} (+${extrasOnlyCost.toFixed(2)})
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {parsed.extras.map((extra) => {
                const active = selectedExtras.includes(extra);
                const itemPrice = getExtraItemPrice(extra);
                return (
                  <button
                    type="button"
                    key={extra}
                    onClick={() => toggleItem(selectedExtras, setSelectedExtras, extra, false)}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1 transition-all ${
                      active
                        ? 'bg-[#ECFDF5] border-[#059669] text-[#047857]'
                        : 'bg-white border-dashed border-[#D5C7BA] text-[#5C4E45] hover:bg-[#FAF8F5]'
                    }`}
                  >
                    <Plus className="w-3 h-3" />
                    <span>{formatOptionLabel(extra, itemPrice)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="px-5 py-4 bg-[#FAF8F5] border-t border-[#E5DCD3] flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="block text-[11px] font-semibold text-[#8C7D73]">
              Base ${baseDiscounted.toFixed(2)} {extraCost > 0 ? `+ Extras $${extraCost.toFixed(2)}` : ''}
            </span>
            <span className="text-base font-black text-[#1E110A]">
              Total: ${totalUnitario.toFixed(2)} MXN
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-[#6E5A4E] hover:bg-stone-200/60"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={!puedeConfirmar}
              onClick={() => onConfirm(buildSummary(), extraCost)}
              className="px-5 py-2.5 rounded-xl text-xs font-black bg-[#8B4513] hover:bg-[#72380F] disabled:opacity-50 text-white shadow-xs flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Agregar a comanda</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
