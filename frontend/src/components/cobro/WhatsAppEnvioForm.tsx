import React from 'react';
import { Send } from 'lucide-react';

interface WhatsAppEnvioFormProps {
  telefono: string;
  enviando: boolean;
  onChangeTelefono: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const WhatsAppEnvioForm: React.FC<WhatsAppEnvioFormProps> = ({
  telefono,
  enviando,
  onChangeTelefono,
  onSubmit,
}) => {
  return (
    <form
      onSubmit={onSubmit}
      className="bg-white border border-[#BBF7D0] rounded-xl p-3 space-y-2 shadow-2xs"
    >
      <label className="block text-[11px] font-bold text-[#15803D]">
        Número de WhatsApp del cliente (opcional)
      </label>
      <div className="flex items-center gap-2">
        <div className="flex items-center flex-1 border border-[#D5C7BA] rounded-lg overflow-hidden bg-[#FAF8F5] focus-within:border-[#16A34A] focus-within:bg-white">
          <span className="px-2.5 text-xs font-bold text-[#6E5A4E] border-r border-[#E5DCD3] select-none">
            +52
          </span>
          <input
            type="tel"
            inputMode="numeric"
            placeholder="10 dígitos (o dejar vacío)"
            value={telefono}
            onChange={(e) => onChangeTelefono(e.target.value)}
            className="w-full px-2.5 py-2 text-xs bg-transparent outline-none text-[#1E110A] placeholder:text-[#A8988D]"
          />
        </div>
        <button
          type="submit"
          disabled={enviando}
          className="px-3.5 py-2 bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-60 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shrink-0 transition-colors"
        >
          <Send className="w-3.5 h-3.5" />
          {enviando ? 'Enviando...' : 'Enviar'}
        </button>
      </div>
    </form>
  );
};
