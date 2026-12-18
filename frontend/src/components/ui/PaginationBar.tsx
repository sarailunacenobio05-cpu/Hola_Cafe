import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationBarProps {
  currentPage: number;
  totalPages: number;
  summaryLeft?: React.ReactNode;
  pageSize?: number;
  variant?: 'numbered' | 'simple';
  onPageChange: (page: number) => void;
}

export const PaginationBar: React.FC<PaginationBarProps> = ({
  currentPage,
  totalPages,
  summaryLeft,
  pageSize,
  variant = 'numbered',
  onPageChange,
}) => {
  const safeTotalPages = Math.max(1, totalPages);

  if (variant === 'simple') {
    return (
      <div className="px-5 py-3.5 bg-[#FAF8F5] border-t border-[#E5DCD3] flex items-center justify-between text-xs text-[#786B63]">
        <span className="font-semibold">
          {summaryLeft ?? `Página ${currentPage} de ${safeTotalPages}`}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
            className="px-3 py-1.5 rounded-lg border border-[#D5C7BA] bg-white hover:bg-[#FAF8F5] disabled:opacity-40 font-bold text-[#1E110A] flex items-center gap-1 transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Anterior</span>
          </button>
          <button
            type="button"
            disabled={currentPage >= safeTotalPages}
            onClick={() => onPageChange(Math.min(safeTotalPages, currentPage + 1))}
            className="px-3 py-1.5 rounded-lg border border-[#D5C7BA] bg-white hover:bg-[#FAF8F5] disabled:opacity-40 font-bold text-[#1E110A] flex items-center gap-1 transition-colors"
          >
            <span>Siguiente</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 bg-[#FAF8F5] border-t border-[#E5DCD3] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#8C7D73]">
      <div>{summaryLeft}</div>

      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
        {typeof pageSize === 'number' && <span className="hidden sm:inline">Filas por página: {pageSize}</span>}
        <div className="flex flex-wrap items-center justify-center gap-1">
          <button
            type="button"
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
            disabled={currentPage <= 1}
            className="w-7 h-7 rounded border border-[#E5DCD3] flex items-center justify-center bg-white text-[#1E110A] disabled:text-[#A8988D] disabled:cursor-not-allowed hover:bg-stone-50"
          >
            ‹
          </button>
          {Array.from({ length: safeTotalPages }).map((_, idx) => {
            const pageNum = idx + 1;
            return (
              <button
                type="button"
                key={pageNum}
                onClick={() => onPageChange(pageNum)}
                className={`w-7 h-7 rounded font-bold flex items-center justify-center ${
                  currentPage === pageNum
                    ? 'bg-[#DF7B1B] text-white shadow-xs'
                    : 'border border-[#E5DCD3] bg-white text-[#1E110A] hover:bg-stone-50'
                }`}
              >
                {pageNum}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => onPageChange(Math.min(safeTotalPages, currentPage + 1))}
            disabled={currentPage >= safeTotalPages}
            className="w-7 h-7 rounded border border-[#E5DCD3] flex items-center justify-center bg-white text-[#1E110A] disabled:text-[#A8988D] disabled:cursor-not-allowed hover:bg-stone-50"
          >
            ›
          </button>
        </div>
      </div>
    </div>
  );
};
