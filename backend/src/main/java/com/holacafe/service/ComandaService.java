package com.holacafe.service;

import com.holacafe.dto.TicketRevisionResponse;
import com.holacafe.exception.ResourceNotFoundException;
import com.holacafe.mapper.ComandaMapper;
import com.holacafe.model.DetalleOrden;
import com.holacafe.model.OrdenComanda;
import com.holacafe.repositories.DetalleOrdenRepository;
import com.holacafe.repositories.OrdenComandaRepository;
import com.holacafe.util.DateRangeHelper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ComandaService {

    private final OrdenComandaRepository ordenComandaRepository;
    private final DetalleOrdenRepository detalleOrdenRepository;
    private final ComandaMapper comandaMapper;

    @Transactional(readOnly = true)
    public List<TicketRevisionResponse> listarTicketsPorFecha(LocalDate fecha) {
        LocalDate fechaConsulta = (fecha != null) ? fecha : LocalDate.now();
        return ordenComandaRepository.findByFechaBetweenOrderByFechaDesc(
                        DateRangeHelper.inicioDelDia(fechaConsulta),
                        DateRangeHelper.finDelDia(fechaConsulta))
                .stream()
                .map(comandaMapper::toTicketRevisionResponse)
                .toList();
    }

    @Transactional
    public TicketRevisionResponse alternarRevisado(String id) {
        OrdenComanda orden = ordenComandaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Comanda no encontrada con ID: " + id));

        orden.setRevisado(!Boolean.TRUE.equals(orden.getRevisado()));
        return comandaMapper.toTicketRevisionResponse(ordenComandaRepository.save(orden));
    }

    @Transactional
    public void marcarPlatilloCompletado(Integer detalleId, boolean completado) {
        DetalleOrden detalle = detalleOrdenRepository.findById(detalleId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Detalle de orden no encontrado con ID: " + detalleId));

        detalle.setCompletado(completado);
        detalle.setFechaCompletado(completado ? LocalDateTime.now() : null);
        detalleOrdenRepository.save(detalle);
    }
}
