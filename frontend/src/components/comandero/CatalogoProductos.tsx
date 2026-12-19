import React from 'react';
import {
  ArrowLeft,
  Coffee,
  CupSoda,
  Layers,
  Plus,
  Search,
  Sparkles,
  Utensils,
  Wine,
} from 'lucide-react';
import { MenuItem } from '../../types';
import {
  calculateDiscountedPrice,
  extractOptionExtraPrice,
  formatOptionExtraTag,
  stripOptionExtraPrice,
} from '../../utils/formatters';
import { esProductoPersonalizable } from './PersonalizarPostreModal';

interface CategoryOption {
  key: string;
  label: string;
}

interface CatalogoProductosProps {
  totalDisponibles: number;
  categories: CategoryOption[];
  selectedCategory: string;
  searchQuery: string;
  filteredCatalog: MenuItem[];
  selectedOptionsByProduct: Record<string, string>;
  onGoBackMesas: () => void;
  onSelectCategory: (catKey: string) => void;
  onSearchChange: (value: string) => void;
  onSelectOption: (productId: string, option: string) => void;
  onAddProduct: (product: MenuItem) => void;
}

const getCategoryIcon = (catKey: string) => {
  if (catKey.includes('coctel')) return <Wine className="w-3.5 h-3.5" />;
  if (
    catKey.includes('fria') ||
    catKey.includes('frappe') ||
    catKey.includes('soda') ||
    catKey.includes('holi') ||
    catKey.includes('smoothie') ||
    catKey.includes('skimo') ||
    catKey.includes('licuado') ||
    catKey.includes('fresco') ||
    catKey.includes('refresh') ||
    catKey.includes('refresco') ||
    catKey.includes('otro')
  ) {
    return <CupSoda className="w-3.5 h-3.5" />;
  }
  if (
    catKey.includes('caliente') ||
    catKey.includes('cafe') ||
    catKey === 'te' ||
    catKey.includes('tisana')
  ) {
    return <Coffee className="w-3.5 h-3.5" />;
  }
  if (catKey.includes('dulce') || catKey.includes('hotcake')) {
    return <Sparkles className="w-3.5 h-3.5" />;
  }
  if (catKey.includes('fresca')) return <Layers className="w-3.5 h-3.5" />;
  return <Utensils className="w-3.5 h-3.5" />;
};

export const CatalogoProductos: React.FC<CatalogoProductosProps> = ({
  totalDisponibles,
  categories,
  selectedCategory,
  searchQuery,
  filteredCatalog,
  selectedOptionsByProduct,
  onGoBackMesas,
  onSelectCategory,
  onSearchChange,
  onSelectOption,
  onAddProduct,
}) => {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={onGoBackMesas}
          className="px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 bg-white border border-[#D5C7BA] text-[#1E110A] hover:border-[#DF7B1B] hover:text-[#DF7B1B] transition-all shadow-2xs"
          title="Volver a Salón de Mesas"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-[#DF7B1B]" />
          <span>Mesas</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectCategory('TODOS')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 shrink-0 transition-all ${
            selectedCategory === 'TODOS'
              ? 'bg-[#7B3F00] text-white shadow-xs'
              : 'bg-white/80 border border-[#D5C7BA] text-[#1E110A] hover:bg-white'
          }`}
        >
          <span className={selectedCategory === 'TODOS' ? 'text-amber-400' : 'text-[#8C7D73]'}>
            <Coffee className="w-3.5 h-3.5" />
          </span>
          <span>Todos ({totalDisponibles})</span>
        </button>

        {categories.map((cat) => (
          <button
            type="button"
            key={cat.key}
            onClick={() => onSelectCategory(cat.key)}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 shrink-0 transition-all ${
              selectedCategory === cat.key
                ? 'bg-[#7B3F00] text-white shadow-xs'
                : 'bg-white/80 border border-[#D5C7BA] text-[#1E110A] hover:bg-white'
            }`}
          >
            <span className={selectedCategory === cat.key ? 'text-amber-400' : 'text-[#8C7D73]'}>
              {getCategoryIcon(cat.key)}
            </span>
            <span>{cat.label}</span>
          </button>
        ))}
      </div>

      <div className="relative">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8C7D73]" />
        <input
          type="text"
          placeholder="Buscar producto por nombre, ingrediente o categoría..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#D5C7BA] rounded-xl text-xs sm:text-sm font-medium text-[#1E110A] focus:outline-none focus:ring-2 focus:ring-amber-500/20"
        />
      </div>

      {filteredCatalog.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5DCD3] p-8 text-center space-y-2">
          <p className="text-sm font-bold text-[#1E110A]">
            No se encontraron productos en esta categoría
          </p>
          <p className="text-xs text-[#8C7D73]">
            Prueba seleccionando &ldquo;Todos&rdquo; o cambiando el término de búsqueda.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 max-h-[calc(100vh-310px)] overflow-y-auto pr-1">
          {filteredCatalog.map((product) => {
            const pct = product.discountPercent || 0;
            const personalizable = esProductoPersonalizable(product);
            const selectedOption =
              !personalizable && product.options && product.options.length > 0
                ? selectedOptionsByProduct[product.id] || product.options[0]
                : undefined;
            const optionExtra = personalizable ? 0 : extractOptionExtraPrice(selectedOption);
            const unitBasePrice = Number((product.price + optionExtra).toFixed(2));
            const discountedPrice = calculateDiscountedPrice(unitBasePrice, pct);

            return (
              <div
                key={product.id}
                className="bg-white rounded-2xl border border-[#E5DCD3] p-4 flex flex-col justify-between shadow-2xs hover:border-[#D5C7BA] transition-all"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h3 className="font-extrabold text-[#1E110A] text-sm leading-snug">
                        {product.name}
                      </h3>
                      {pct > 0 && (
                        <span className="bg-[#E6F7F0] text-[#059669] border border-[#A7F3D0] text-[10px] font-black px-1.5 py-0.5 rounded-md">
                          -{pct}%
                        </span>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      {pct > 0 ? (
                        <>
                          <span className="block text-[10px] line-through text-[#A8988D] font-bold">
                            ${unitBasePrice.toFixed(2)}
                          </span>
                          <span className="font-black text-[#059669] text-sm">
                            ${discountedPrice.toFixed(2)}
                          </span>
                        </>
                      ) : (
                        <span className="font-black text-[#8B4513] text-sm">
                          ${unitBasePrice.toFixed(2)}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-[#8C7D73] mt-1.5 line-clamp-2 leading-relaxed">
                    {product.description}
                  </p>

                  {personalizable ? (
                    <div className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FFF7ED] border border-[#FDE68A] text-[11px] font-bold text-[#7B3F00]">
                      <Sparkles className="w-3 h-3 text-[#DF7B1B]" />
                      <span>Personalizable · Armar pedido</span>
                    </div>
                  ) : (
                    product.options &&
                    product.options.length > 0 && (() => {
                      const hasPricedVariants = product.options.some(
                        (o) => extractOptionExtraPrice(o) > 0,
                      );
                      return (
                        <div className="mt-2.5">
                          <select
                            value={selectedOptionsByProduct[product.id] || product.options[0]}
                            onChange={(e) => onSelectOption(product.id, e.target.value)}
                            className="w-full px-2.5 py-1 bg-[#FAF8F5] border border-[#E5DCD3] rounded-lg text-[11px] font-semibold text-[#1E110A] focus:outline-none"
                          >
                            {product.options.map((opt) => {
                              const optExtra = extractOptionExtraPrice(opt);
                              const optTotal = Number((product.price + optExtra).toFixed(2));
                              return (
                                <option key={opt} value={opt}>
                                  {hasPricedVariants
                                    ? `${stripOptionExtraPrice(opt)} — $${optTotal.toFixed(2)}${
                                        optExtra > 0 ? ` (+$${formatOptionExtraTag(optExtra)})` : ''
                                      }`
                                    : opt}
                                </option>
                              );
                            })}
                          </select>
                        </div>
                      );
                    })()
                  )}
                </div>

                <div className="flex items-center justify-between pt-3 mt-3 border-t border-[#F5EFEB] gap-2">
                  <span className="text-[10px] font-semibold text-[#8C7D73] bg-[#FAF8F5] px-2 py-0.5 rounded-md border border-[#E5DCD3] truncate">
                    {product.category}
                  </span>

                  <button
                    type="button"
                    onClick={() => onAddProduct(product)}
                    className="px-3.5 py-1.5 bg-[#8B4513] hover:bg-[#72380F] text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1 active:scale-95 shrink-0"
                  >
                    {personalizable ? (
                      <Sparkles className="w-3 h-3" />
                    ) : (
                      <Plus className="w-3 h-3" />
                    )}
                    <span>{personalizable ? 'Armar' : 'Agregar'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
