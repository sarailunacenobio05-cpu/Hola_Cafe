import React, { useState } from 'react';
import Swal from 'sweetalert2';
import { Plus, Printer } from 'lucide-react';
import { useApp, CorteCajaItem } from '../context/AppContext';
import { Mesa } from '../models';
import { ticketPrintService } from '../services';
import { AdminLayout } from '../components/layout/AdminLayout';
import { PaginationBar } from '../components/ui/PaginationBar';
import { formatDecimal } from '../utils/formatters';
import { showToast } from '../utils/alerts';

export const CajaView: React.FC = () => {
  const {
    cortesCaja: cortes,
    ventasPendientesCorte,
    ticketsPendientesCorte,
    realizarCorteCaja,
    tables,
  } = useApp();
  const [paginaActual, setPaginaActual] = useState(1);
  const filasPorPagina = 5;

  const cuentasAbiertas = tables.filter((t) => new Mesa(t).hasOpenAccount()).length;
  const hayIngresosPendientes = ventasPendientesCorte > 0;

  const handleNuevoCorte = () => {
    if (!hayIngresosPendientes) {
      Swal.fire({
        icon: 'info',
        title: 'Sin ingresos pendientes',
        text: 'Ya se realizó el corte con los ingresos acumulados. Registra nuevos cobros para realizar el siguiente corte de caja.',
        confirmButtonColor: '#DF7B1B',
        background: '#FAF8F5',
        color: '#1E110A',
      });
      return;
    }

    const nuevoCorte = realizarCorteCaja();
    if (!nuevoCorte) return;

    setPaginaActual(1);
    showToast({
      icon: 'success',
      title: `Corte ${nuevoCorte.id} registrado${
        nuevoCorte.horaCorte ? ` (${nuevoCorte.horaCorte} h)` : ''
      }`,
      text: `$${formatDecimal(nuevoCorte.total)} · Ya disponible en Revisión de tickets.`,
      timer: 3200,
    });
  };

  const handleImprimirCorte = (corte: CorteCajaItem) => {
    ticketPrintService.printCashClosingReport(corte, () => {
      Swal.fire({
        title: 'Error de impresión',
        text: 'No se pudo preparar el comprobante para imprimir.',
        icon: 'error',
        confirmButtonColor: '#7B3F00',
      });
    });
  };

  const totalPaginas = Math.ceil(cortes.length / filasPorPagina) || 1;
  const elementosPaginados = cortes.slice(
    (paginaActual - 1) * filasPorPagina,
    paginaActual * filasPorPagina,
  );

  return (
    <AdminLayout sidebarSubTitle="CAJA" breadcrumbTitle="Caja">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-black text-[#1E110A] tracking-tight">Caja</h1>
          <p className="text-xs sm:text-sm text-[#786B63] mt-1 font-medium">
            Cuentas abiertas por mesa, cobro y emisión de tickets.
          </p>
        </div>

        <div className="inline-flex items-center bg-white border border-[#E5DCD3] rounded-2xl overflow-hidden self-start md:self-auto shadow-2xs divide-x divide-[#E5DCD3]">
          <div className="px-5 py-3 text-left min-w-[130px]">
            <span className="block text-[11px] font-semibold text-[#8C7D73]">
              Ventas por cortar
            </span>
            <span className="text-xl sm:text-2xl font-black text-[#1E110A] leading-tight">
              ${formatDecimal(ventasPendientesCorte)}
            </span>
          </div>
          <div className="px-5 py-3 text-left min-w-[110px]">
            <span className="block text-[11px] font-semibold text-[#8C7D73]">Cuentas abiertas</span>
            <span className="text-xl sm:text-2xl font-black text-[#DF7B1B] leading-tight">
              {cuentasAbiertas}
            </span>
          </div>
          <div className="px-5 py-3 text-left min-w-[110px]">
            <span className="block text-[11px] font-semibold text-[#8C7D73]">Tickets impresos</span>
            <span className="text-xl sm:text-2xl font-black text-[#1E110A] leading-tight">
              {ticketsPendientesCorte}
            </span>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#E5DCD3] shadow-sm overflow-hidden">
        <div className="p-6 border-b border-[#F5EFEB] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-black text-[#1E110A]">Historial de cortes</h2>
            <p className="text-xs text-[#8C7D73] mt-0.5">
              Últimos {cortes.length} cortes realizados en la caja.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="text-xs font-bold text-[#8C7D73] bg-[#FAF8F5] border border-[#E5DCD3] px-3 py-1.5 rounded-lg">
              {cortes.length} REGISTROS
            </span>
            <button
              type="button"
              onClick={handleNuevoCorte}
              title={
                hayIngresosPendientes
                  ? 'Realizar corte de caja con los ingresos acumulados'
                  : 'No hay ingresos pendientes por cortar'
              }
              className={`px-4 py-2 rounded-xl text-xs font-black transition-all shadow-sm flex items-center gap-1.5 ${
                hayIngresosPendientes
                  ? 'bg-[#DF7B1B] hover:bg-[#C96910] text-white'
                  : 'bg-[#E5DCD3] text-[#8C7D73] cursor-not-allowed'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{hayIngresosPendientes ? 'Realizar corte' : 'Sin ingresos nuevos'}</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF8F5] text-[#8C7D73] font-bold border-b border-[#E5DCD3] uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3.5 px-6">ID</th>
                <th className="py-3.5 px-6">FECHA Y HORA</th>
                <th className="py-3.5 px-6 text-right">ENCARGADO DEL CORTE</th>
                <th className="py-3.5 px-6 text-right">TOTAL</th>
                <th className="py-3.5 px-6 text-right">IMPRIMIR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F5EFEB] font-medium text-[#1E110A]">
              {elementosPaginados.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-10 px-6 text-center text-[#8C7D73] text-xs font-semibold"
                  >
                    Aún no hay cortes realizados. Cuando un mesero genere tickets podrás realizar el
                    corte de caja aquí.
                  </td>
                </tr>
              ) : (
                elementosPaginados.map((corte) => (
                  <tr key={corte.id} className="hover:bg-amber-50/20 transition-colors">
                    <td className="py-4 px-6 font-bold text-[#1E110A]">{corte.id}</td>
                    <td className="py-4 px-6 text-[#786B63]">{corte.fecha}</td>
                    <td className="py-4 px-6 text-right text-[#786B63] font-medium">
                      {corte.mesero}
                    </td>
                    <td className="py-4 px-6 text-right font-black text-[#1E110A]">
                      ${formatDecimal(corte.total)}
                    </td>
                    <td className="py-4 px-6 text-right">
                      <button
                        type="button"
                        onClick={() => handleImprimirCorte(corte)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#D5C7BA] hover:bg-stone-50 rounded-xl text-xs font-bold text-[#1E110A] transition-colors shadow-2xs"
                      >
                        <Printer className="w-3.5 h-3.5 text-[#8C7D73]" />
                        <span>Imprimir</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <PaginationBar
          currentPage={paginaActual}
          totalPages={totalPaginas}
          pageSize={filasPorPagina}
          summaryLeft={
            <span>
              Mostrando {elementosPaginados.length} de {cortes.length} cortes registrados
            </span>
          }
          onPageChange={setPaginaActual}
        />
      </div>
    </AdminLayout>
  );
};
