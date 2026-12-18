import React, { useEffect, useState } from 'react';
import { Menu } from 'lucide-react';
import { AdminSidebar } from '../AdminSidebar';
import { AdminNotificacionesBell } from '../AdminNotificacionesBell';
import { UsuarioPerfilNavbar } from '../UsuarioPerfilNavbar';

interface AdminLayoutProps {
  sidebarSubTitle: string;
  breadcrumbTitle: string;
  headerLeftExtra?: React.ReactNode;
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  sidebarSubTitle,
  breadcrumbTitle,
  headerLeftExtra,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [mobileMenuOpen]);

  return (
    <div className="min-h-screen bg-[#F5EFEB] text-[#1E110A] flex flex-row font-sans selection:bg-amber-100">
      {/* Sidebar fijo en escritorio */}
      <div className="hidden lg:flex lg:sticky lg:top-0 lg:h-screen shrink-0">
        <AdminSidebar currentSubTitle={sidebarSubTitle} />
      </div>

      {/* Cajón lateral deslizable en móvil / tablet */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Menú de administración"
        >
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 h-full max-w-[82vw] flex shadow-2xl overflow-y-auto animate-in slide-in-from-left duration-150">
            <AdminSidebar
              currentSubTitle={sidebarSubTitle}
              onNavigate={() => setMobileMenuOpen(false)}
              onClose={() => setMobileMenuOpen(false)}
              className="w-64 max-w-[82vw] min-h-full"
            />
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-[#E7DDD3] px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3 shrink-0 sticky top-0 z-30">
          <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menú de navegación"
              className="lg:hidden p-2 -ml-1 rounded-xl border border-[#E5DCD3] bg-[#FAF8F5] text-[#1E110A] hover:bg-[#EFE6DA] transition-colors shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs min-w-0">
              <span className="text-[#1E110A] font-bold truncate">{breadcrumbTitle}</span>
            </div>
            <div className="hidden sm:flex items-center">{headerLeftExtra}</div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
            <AdminNotificacionesBell />
            <UsuarioPerfilNavbar />
          </div>
        </header>

        <main className="p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-4 sm:space-y-6 flex-1 min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
};
