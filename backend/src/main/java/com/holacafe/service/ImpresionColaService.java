package com.holacafe.service;

import com.holacafe.dto.EncolarImpresionRequest;
import com.holacafe.dto.TrabajoImpresionDTO;
import com.holacafe.model.TrabajoImpresion;
import com.holacafe.repositories.TrabajoImpresionRepository;
import com.holacafe.util.DateRangeHelper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ImpresionColaService {

    private static final DateTimeFormatter HORA_FMT = DateTimeFormatter.ofPattern("HH:mm:ss");

    private final TrabajoImpresionRepository trabajoImpresionRepository;

    @Transactional
    public TrabajoImpresionDTO encolar(EncolarImpresionRequest req, String usuarioFallback) {
        String id = "prt-" + UUID.randomUUID().toString().substring(0, 8);
        String tipo = req.getTipo() != null ? req.getTipo().trim().toUpperCase() : "THERMAL";
        String solicitante = (req.getSolicitadoPor() != null && !req.getSolicitadoPor().isBlank())
                ? req.getSolicitadoPor().trim()
                : (usuarioFallback != null ? usuarioFallback : "Mesero");
        LocalDateTime ahora = DateRangeHelper.ahoraMexico();

        TrabajoImpresion entity = new TrabajoImpresion();
        entity.setId(id);
        entity.setTipo(tipo);
        entity.setFolio(req.getFolio() != null ? req.getFolio() : "");
        entity.setSolicitadoPor(solicitante);
        entity.setPayloadJson(req.getPayloadJson());
        entity.setEstado("PENDIENTE");
        entity.setCreadoEn(ahora);

        TrabajoImpresion guardado = trabajoImpresionRepository.save(entity);
        // Limpiar trabajos impresos de más de 48 horas para mantener la tabla ligera
        trabajoImpresionRepository.deleteByEstadoAndImpresoEnBefore("IMPRESO", ahora.minusHours(48));

        return toDto(guardado);
    }

    @Transactional(readOnly = true)
    public List<TrabajoImpresionDTO> listarPendientes() {
        return trabajoImpresionRepository.findByEstadoOrderByCreadoEnAsc("PENDIENTE")
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public boolean marcarCompletado(String id) {
        return trabajoImpresionRepository.findById(id)
                .map(entity -> {
                    entity.setEstado("IMPRESO");
                    entity.setImpresoEn(DateRangeHelper.ahoraMexico());
                    trabajoImpresionRepository.save(entity);
                    return true;
                })
                .orElse(false);
    }

    private TrabajoImpresionDTO toDto(TrabajoImpresion entity) {
        return TrabajoImpresionDTO.builder()
                .id(entity.getId())
                .tipo(entity.getTipo())
                .folio(entity.getFolio())
                .solicitadoPor(entity.getSolicitadoPor())
                .payloadJson(entity.getPayloadJson())
                .estado(entity.getEstado())
                .creadoEn(entity.getCreadoEn() != null ? entity.getCreadoEn().format(HORA_FMT) : "")
                .build();
    }
}
