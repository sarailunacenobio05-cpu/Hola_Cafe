import { useEffect, useRef, useState } from 'react';
import { User } from '../types';
import {
  authService,
  impresionService,
  PRINT_STATION_EVENT,
  ticketPrintService,
  type PrintableRevisionTicketData,
  type PrintableThermalTicketData,
} from '../services';
import { CorteCajaItem } from '../models';
import { showToast } from '../utils/alerts';

const PRINT_POLL_MS = 3000;

export function usePrintStation(currentUser: User | null) {
  const [enabled, setEnabled] = useState<boolean>(() =>
    impresionService.isPrintStationEnabled(),
  );
  const processingIdsRef = useRef<Set<string>>(new Set());
  const isCheckingRef = useRef<boolean>(false);

  useEffect(() => {
    const onToggle = (e: Event) => {
      const custom = e as CustomEvent<boolean>;
      setEnabled(Boolean(custom.detail));
    };
    window.addEventListener(PRINT_STATION_EVENT, onToggle);
    return () => window.removeEventListener(PRINT_STATION_EVENT, onToggle);
  }, []);

  useEffect(() => {
    if (!enabled || !currentUser || !authService.getToken()) return;
    if (
      currentUser.role !== 'Administrador' &&
      currentUser.role !== 'Mesero' &&
      currentUser.role !== 'Cocinero'
    ) {
      return;
    }

    let activo = true;

    const revisarCola = async () => {
      if (!activo || !authService.getToken()) return;
      if (document.visibilityState === 'hidden' || isCheckingRef.current) return;
      isCheckingRef.current = true;
      try {
        const pendientes = await impresionService.listarPendientes();
        if (!activo || pendientes.length === 0) return;

        for (const job of pendientes) {
          if (processingIdsRef.current.has(job.id)) continue;
          processingIdsRef.current.add(job.id);

          try {
            await impresionService.marcarCompletado(job.id);
            const payload = JSON.parse(job.payloadJson);

            if (job.tipo === 'THERMAL') {
              ticketPrintService.printThermalTicket(payload as PrintableThermalTicketData);
            } else if (job.tipo === 'REVISION') {
              ticketPrintService.printRevisionTicket(payload as PrintableRevisionTicketData);
            } else if (job.tipo === 'CORTE') {
              ticketPrintService.printCashClosingReport(payload as CorteCajaItem);
            }

            showToast({
              icon: 'info',
              title: `Imprimiendo ticket #${String(job.folio).replace(/^#/, '')}`,
              text: `Enviado desde dispositivo de ${job.solicitadoPor}`,
              timer: 2600,
              background: '#FAF8F5',
            });
          } catch {
            // Si falla el parseo o red, continuar con los demás trabajos
          }
        }
      } catch {
        // Silenciar errores transitorios en polling
      } finally {
        isCheckingRef.current = false;
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        revisarCola();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    revisarCola();
    const intervalId = window.setInterval(revisarCola, PRINT_POLL_MS);
    return () => {
      activo = false;
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [enabled, currentUser]);

  return {
    isPrintStationEnabled: enabled,
    setPrintStationEnabled: (next: boolean) => impresionService.setPrintStationEnabled(next),
  };
}
