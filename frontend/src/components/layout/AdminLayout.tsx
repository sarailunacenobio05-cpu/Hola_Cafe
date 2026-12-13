import React from 'react';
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
  return (
    <div className="min-h-screen bg-[#F5EFEB] text-[#1E110A] flex flex-row font-sans selection:bg-amber-100">
      <AdminSidebar currentSubTitle={sidebarSubTitle} />

      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <header className="bg-white border-b border-[#E7DDD3] px-8 py-3.5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[#1E110A] font-bold">{breadcrumbTitle}</span>
            </div>
            {headerLeftExtra}
          </div>

          <div className="flex items-center gap-4">
            <AdminNotificacionesBell />
            <UsuarioPerfilNavbar />
          </div>
        </header>

        <main className="p-8 max-w-6xl w-full mx-auto space-y-6 flex-1">{children}</main>
      </div>
    </div>
  );
};
