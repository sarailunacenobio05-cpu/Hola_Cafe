import React, { useMemo, useState } from 'react';
import { Plus, Sparkles, X } from 'lucide-react';

export interface OptionGroup {
  key: 'sabor' | 'base' | 'fruta' | 'topping' | 'extra';
  prefix: string;
  label: string;
  hint: string;
  placeholder: string;
  chipClass: string;
  accentClass: string;
}

const PREFIX_MAP: Record<OptionGroup['key'], string> = {
  sabor: 'Sabor: ',
  base: 'Base: ',
  fruta: 'Fruta: ',
  topping: 'Topping: ',
  extra: 'Extra: ',
};

const GROUPS: OptionGroup[] = [
  {
    key: 'sabor',
    prefix: PREFIX_MAP.sabor,
    label: 'Sabores de la casa',
    hint: 'Combinaciones listas para elegir rápido',
    placeholder: 'Ej. Oreo, Lotus, Ferrero...',
    chipClass: 'bg-[#FFF7ED] border-[#FDBA74] text-[#7B3F00]',
    accentClass: 'text-[#7B3F00]',
  },
  {
    key: 'base',
    prefix: PREFIX_MAP.base,
    label: 'Base',
    hint: 'Cremas o jarabes incluidos',
    placeholder: 'Ej. Nutella, Cajeta, Maple...',
    chipClass: 'bg-[#7B3F00] border-[#7B3F00] text-white',
    accentClass: 'text-[#7B3F00]',
  },
  {
    key: 'fruta',
    prefix: PREFIX_MAP.fruta,
    label: 'Fruta',
    hint: 'Frutas frescas disponibles',
    placeholder: 'Ej. Fresa, Plátano, Uva...',
    chipClass: 'bg-[#DF7B1B] border-[#DF7B1B] text-white',
    accentClass: 'text-[#B45309]',
  },
  {
    key: 'topping',
    prefix: PREFIX_MAP.topping,
    label: 'Topping incluido',
    hint: 'Toppings base al armar al gusto',
    placeholder: 'Ej. Nuez, Almendra, Chocorrol...',
    chipClass: 'bg-[#3E2723] border-[#3E2723] text-white',
    accentClass: 'text-[#3E2723]',
  },
  {
    key: 'extra',
    prefix: PREFIX_MAP.extra,
    label: 'Toppings extra (+$5.00 c/u)',
    hint: 'Se cobran automáticamente +$5.00 por cada extra',
    placeholder: 'Ej. Nuez, Lotus, Chips Ahoy...',
    chipClass: 'bg-[#ECFDF5] border-[#059669] text-[#047857]',
    accentClass: 'text-[#059669]',
  },
];

export const CUSTOMIZABLE_PREFIX_REGEX = /^(Sabor:|Base:|Fruta:|Topping:|Extra:)/i;

export function parseGroupedOptions(options: string[]) {
  const buckets: Record<OptionGroup['key'], string[]> = {
    sabor: [],
    base: [],
    fruta: [],
    topping: [],
    extra: [],
  };
  const otros: string[] = [];

  for (const raw of options) {
    const trimmed = (raw || '').trim();
    if (!trimmed) continue;
    const lower = trimmed.toLowerCase();

    if (lower.startsWith('sabor:')) {
      const val = trimmed.slice(6).trim();
      if (val && !buckets.sabor.includes(val)) buckets.sabor.push(val);
    } else if (lower.startsWith('base:')) {
      const val = trimmed.slice(5).trim();
      if (val && !buckets.base.includes(val)) buckets.base.push(val);
    } else if (lower.startsWith('fruta:')) {
      const val = trimmed.slice(6).trim();
      if (val && !buckets.fruta.includes(val)) buckets.fruta.push(val);
    } else if (lower.startsWith('topping:')) {
      const val = trimmed.slice(8).trim();
      if (val && !buckets.topping.includes(val)) buckets.topping.push(val);
    } else if (lower.startsWith('extra:')) {
      const val = trimmed.slice(6).trim();
      if (val && !buckets.extra.includes(val)) buckets.extra.push(val);
    } else if (!otros.includes(trimmed)) {
      otros.push(trimmed);
    }
  }

  return { buckets, otros };
}

export function buildPrefixedOptions(
  buckets: Record<OptionGroup['key'], string[]>,
  otros: string[],
): string[] {
  return [
    ...buckets.sabor.map((v) => `${PREFIX_MAP.sabor}${v}`),
    ...buckets.base.map((v) => `${PREFIX_MAP.base}${v}`),
    ...buckets.fruta.map((v) => `${PREFIX_MAP.fruta}${v}`),
    ...buckets.topping.map((v) => `${PREFIX_MAP.topping}${v}`),
    ...buckets.extra.map((v) => `${PREFIX_MAP.extra}${v}`),
    ...otros,
  ];
}

interface OpcionesPersonalizablesEditorProps {
  options: string[];
  onChange: (nextOptions: string[]) => void;
  showFlavorsTab: boolean;
}

export const OpcionesPersonalizablesEditor: React.FC<OpcionesPersonalizablesEditorProps> = ({
  options,
  onChange,
  showFlavorsTab,
}) => {
  const { buckets, otros } = useMemo(() => parseGroupedOptions(options), [options]);
  const hasFlavors = showFlavorsTab || buckets.sabor.length > 0;
  const [activeTab, setActiveTab] = useState<'sabor' | 'libre'>(
    hasFlavors ? 'sabor' : 'libre',
  );
  const [inputs, setInputs] = useState<Record<OptionGroup['key'] | 'otros', string>>({
    sabor: '',
    base: '',
    fruta: '',
    topping: '',
    extra: '',
    otros: '',
  });

  const handleAdd = (key: OptionGroup['key']) => {
    const raw = inputs[key];
    const nuevos = raw
      .split(',')
      .map((s) => s.trim())
      .filter((s) => Boolean(s) && !buckets[key].includes(s));
    if (nuevos.length === 0) return;

    const nextBuckets = {
      ...buckets,
      [key]: [...buckets[key], ...nuevos],
    };
    onChange(buildPrefixedOptions(nextBuckets, otros));
    setInputs((prev) => ({ ...prev, [key]: '' }));
  };

  const handleRemove = (key: OptionGroup['key'], value: string) => {
    const nextBuckets = {
      ...buckets,
      [key]: buckets[key].filter((v) => v !== value),
    };
    onChange(buildPrefixedOptions(nextBuckets, otros));
  };

  const handleAddOtro = () => {
    const nuevos = inputs.otros
      .split(',')
      .map((s) => s.trim())
      .filter((s) => Boolean(s) && !otros.includes(s));
    if (nuevos.length === 0) return;
    onChange(buildPrefixedOptions(buckets, [...otros, ...nuevos]));
    setInputs((prev) => ({ ...prev, otros: '' }));
  };

  const handleRemoveOtro = (value: string) => {
    onChange(buildPrefixedOptions(buckets, otros.filter((v) => v !== value)));
  };

  const renderGroupSection = (group: OptionGroup) => {
    const items = buckets[group.key];
    return (
      <div
        key={group.key}
        className={`rounded-xl border p-3 space-y-2.5 ${
          group.key === 'extra'
            ? 'bg-[#F0FDF4]/60 border-[#BBF7D0]'
            : 'bg-[#FAF8F5] border-[#E5DCD3]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-1">
          <div>
            <h4 className={`text-[11px] font-black uppercase tracking-wider ${group.accentClass}`}>
              {group.label}
            </h4>
            <p className="text-[10px] text-[#8C7D73] font-medium">{group.hint}</p>
          </div>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-[#E5DCD3] text-[#6E5A4E]">
            {items.length}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {items.length === 0 ? (
            <span className="text-[11px] text-[#A8988D] italic py-0.5">
              Sin elementos en esta sección todavía.
            </span>
          ) : (
            items.map((val) => (
              <span
                key={`${group.key}-${val}`}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-[11px] font-bold ${group.chipClass}`}
              >
                <span>{group.key === 'extra' ? `${val} (+$5)` : val}</span>
                <button
                  type="button"
                  onClick={() => handleRemove(group.key, val)}
                  aria-label={`Quitar ${val}`}
                  className="opacity-75 hover:opacity-100 rounded-full p-0.5 transition-opacity"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5 pt-0.5">
          <input
            type="text"
            value={inputs[group.key]}
            onChange={(e) => setInputs((prev) => ({ ...prev, [group.key]: e.target.value }))}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAdd(group.key);
              }
            }}
            placeholder={group.placeholder}
            className="flex-1 px-3 py-1.5 bg-white border border-dashed border-[#D5C7BA] rounded-lg text-xs text-[#1E110A] focus:outline-none focus:border-[#DF7B1B]"
          />
          <button
            type="button"
            onClick={() => handleAdd(group.key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1 shrink-0 border transition-colors ${
              group.key === 'extra'
                ? 'bg-[#059669] hover:bg-[#047857] border-[#059669] text-white'
                : 'bg-white hover:bg-[#FFF7ED] border-[#D5C7BA] text-[#7B3F00]'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Agregar</span>
          </button>
        </div>
      </div>
    );
  };

  const flavorGroup = GROUPS.find((g) => g.key === 'sabor')!;
  const libreGroups = GROUPS.filter((g) => g.key === 'base' || g.key === 'fruta' || g.key === 'topping');
  const extraGroup = GROUPS.find((g) => g.key === 'extra')!;
  const libreCount = buckets.base.length + buckets.fruta.length + buckets.topping.length;
  const currentTab = hasFlavors ? activeTab : 'libre';

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-[#DF7B1B]" />
          <span className="font-bold text-[#1E110A] text-xs">
            Editor visual de opciones (vista igual al mesero)
          </span>
        </div>
      </div>

      {hasFlavors && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-1 bg-[#FAF8F5] border border-[#E5DCD3] rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('sabor')}
            className={`py-2 px-3 rounded-lg text-xs font-extrabold transition-all ${
              currentTab === 'sabor'
                ? 'bg-[#7B3F00] text-white shadow-xs'
                : 'text-[#6E5A4E] hover:text-[#1E110A]'
            }`}
          >
            Sabor de la casa ({buckets.sabor.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('libre')}
            className={`py-2 px-3 rounded-lg text-xs font-extrabold transition-all ${
              currentTab === 'libre'
                ? 'bg-[#7B3F00] text-white shadow-xs'
                : 'text-[#6E5A4E] hover:text-[#1E110A]'
            }`}
          >
            Arma al gusto ({libreCount})
          </button>
        </div>
      )}

      {currentTab === 'sabor' && hasFlavors ? (
        renderGroupSection(flavorGroup)
      ) : (
        <div className="space-y-2.5">{libreGroups.map(renderGroupSection)}</div>
      )}

      {renderGroupSection(extraGroup)}

      {otros.length > 0 && (
        <div className="rounded-xl border border-stone-200 bg-stone-50 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-[11px] font-black uppercase tracking-wider text-stone-600">
              Otras variantes sin categoría
            </h4>
            <span className="text-[10px] font-bold text-stone-500">{otros.length}</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {otros.map((val) => (
              <span
                key={`otro-${val}`}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-stone-200 text-stone-700 text-[11px] font-semibold"
              >
                <span>{val}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveOtro(val)}
                  aria-label={`Quitar ${val}`}
                  className="text-stone-400 hover:text-stone-700"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex flex-col sm:flex-row gap-1.5">
            <input
              type="text"
              value={inputs.otros}
              onChange={(e) => setInputs((prev) => ({ ...prev, otros: e.target.value }))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddOtro();
                }
              }}
              placeholder="Agregar otra variante..."
              className="flex-1 px-3 py-1.5 bg-white border border-dashed border-stone-300 rounded-lg text-xs focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddOtro}
              className="px-3 py-1.5 bg-stone-200 hover:bg-stone-300 text-stone-800 rounded-lg text-xs font-bold"
            >
              + Agregar
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
