package com.holacafe.service;

import com.holacafe.dto.EncolarImpresionRequest;
import com.holacafe.dto.TrabajoImpresionDTO;
import com.holacafe.util.DateRangeHelper;
import org.springframework.stereotype.Service;

import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedDeque;

@Service
public class ImpresionColaService {

    private static final int MAX_HISTORIAL = 60;
    private static final DateTimeFormatter HORA_FMT = DateTimeFormatter.ofPattern("HH:mm:ss");

    private final ConcurrentLinkedDeque<TrabajoImpresionDTO> cola = new ConcurrentLinkedDeque<>();
    private final Map<String, TrabajoImpresionDTO> porId = new ConcurrentHashMap<>();

    public TrabajoImpresionDTO encolar(EncolarImpresionRequest req, String usuarioFallback) {
        String id = "prt-" + UUID.randomUUID().toString().substring(0, 8);
        String tipo = req.getTipo() != null ? req.getTipo().trim().toUpperCase() : "THERMAL";
        String solicitante = (req.getSolicitadoPor() != null && !req.getSolicitadoPor().isBlank())
                ? req.getSolicitadoPor().trim()
                : (usuarioFallback != null ? usuarioFallback : "Mesero");

        TrabajoImpresionDTO trabajo = TrabajoImpresionDTO.builder()
                .id(id)
                .tipo(tipo)
                .folio(req.getFolio() != null ? req.getFolio() : "")
                .solicitadoPor(solicitante)
                .payloadJson(req.getPayloadJson())
                .estado("PENDIENTE")
                .creadoEn(DateRangeHelper.ahoraMexico().format(HORA_FMT))
                .build();

        cola.addLast(trabajo);
        porId.put(id, trabajo);
        limpiarAntiguos();
        return trabajo;
    }

    public List<TrabajoImpresionDTO> listarPendientes() {
        return cola.stream()
                .filter(t -> "PENDIENTE".equals(t.getEstado()))
                .toList();
    }

    public boolean marcarCompletado(String id) {
        TrabajoImpresionDTO trabajo = porId.get(id);
        if (trabajo == null) return false;
        trabajo.setEstado("IMPRESO");
        return true;
    }

    private void limpiarAntiguos() {
        while (cola.size() > MAX_HISTORIAL) {
            TrabajoImpresionDTO viejo = cola.pollFirst();
            if (viejo != null) {
                porId.remove(viejo.getId());
            }
        }
    }
}
