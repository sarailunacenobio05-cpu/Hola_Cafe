import React from 'react';
import { X } from 'lucide-react';
import { OrderItem } from '../../types';

interface NotaCocinaModalProps {
  item: OrderItem | null;
  notaTexto: string;
  onChangeTexto: (value: string) => void;
  onClose: () => void;
  onSave: () => void;
}

export const NotaCocinaModal: React.FC<NotaCocinaModalProps> = ({
  item,
  notaTexto,
  onChangeTexto,
  onClose,
  onSave,
}) => {
  if (!item) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl border border-[#E5DCD3] w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="p-5 border-b border-[#F5EFEB] flex items-center justify-between bg-[#FAF8F5]">
          <div>
            <h3 className="font-extrabold text-[#1E110A] text-base">Nota para cocina</h3>
            <p className="text-xs text-[#786B63] mt-0.5">{item.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-[#8C7D73] hover:text-[#1E110A] hover:bg-stone-200/50 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSave();
          }}
          className="p-5 space-y-4 text-xs"
        >
          <div>
            <label className="block font-bold text-[#1E110A] mb-1.5">
              Especificaciones del producto
            </label>
            <textarea
              rows={3}
              value={notaTexto}
              onChange={(e) => onChangeTexto(e.target.value)}
              placeholder="Ej. Sin azúcar, leche deslactosada, alergia a frutos secos..."
              className="w-full px-3 py-2.5 bg-[#FAF8F5] border border-[#D5C7BA] rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/30 font-medium resize-none"
            />
          </div>

          <div className="pt-2 border-t border-[#F5EFEB] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-[#6E5A4E] hover:text-[#1E110A] rounded-xl"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-[#8B4513] hover:bg-[#72380F] text-white rounded-xl text-xs font-bold transition-all shadow-md"
            >
              Guardar nota
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
