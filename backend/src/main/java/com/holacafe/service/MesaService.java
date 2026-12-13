package com.holacafe.service;

import com.holacafe.dto.MesaResponse;
import com.holacafe.exception.ResourceNotFoundException;
import com.holacafe.mapper.MesaMapper;
import com.holacafe.model.Mesa;
import com.holacafe.model.OrdenComanda;
import com.holacafe.repositories.MesaRepository;
import com.holacafe.repositories.OrdenComandaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class MesaService {

    private final MesaRepository mesaRepository;
    private final OrdenComandaRepository ordenComandaRepository;
    private final MesaMapper mesaMapper;

    @Transactional(readOnly = true)
    public List<MesaResponse> listarTodas() {
        return mesaRepository.findAll().stream()
                .map(this::construirRespuestaMesa)
                .toList();
    }

    @Transactional
    public MesaResponse cambiarEstado(String id, String nuevoEstado) {
        Mesa mesa = mesaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Mesa no encontrada con ID: " + id));
        mesa.setEstado(nuevoEstado.toUpperCase());
        return construirRespuestaMesa(mesaRepository.save(mesa));
    }

    private MesaResponse construirRespuestaMesa(Mesa mesa) {
        OrdenComanda comandaActiva = null;
        if (!"LIBRE".equalsIgnoreCase(mesa.getEstado())
                && !"Limpia / Disponible".equalsIgnoreCase(mesa.getEstado())) {
            List<OrdenComanda> comandas = ordenComandaRepository.findByMesaIdOrderByFechaDesc(mesa.getId());
            if (!comandas.isEmpty()) {
                comandaActiva = comandas.get(0);
            }
        }
        return mesaMapper.toResponse(mesa, comandaActiva);
    }
}
