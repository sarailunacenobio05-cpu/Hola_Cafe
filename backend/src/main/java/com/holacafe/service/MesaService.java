package com.holacafe.service;

import com.holacafe.dto.GuardarMesaRequest;
import com.holacafe.dto.MesaResponse;
import com.holacafe.exception.ResourceNotFoundException;
import com.holacafe.mapper.MesaMapper;
import com.holacafe.model.Mesa;
import com.holacafe.model.OrdenComanda;
import com.holacafe.model.Usuario;
import com.holacafe.repositories.BotonRepository;
import com.holacafe.repositories.MesaRepository;
import com.holacafe.repositories.OrdenComandaRepository;
import com.holacafe.repositories.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class MesaService {

    private static final String ESTADO_DISPONIBLE_DEFAULT = "Limpia / Disponible";

    private final MesaRepository mesaRepository;
    private final OrdenComandaRepository ordenComandaRepository;
    private final UsuarioRepository usuarioRepository;
    private final BotonRepository botonRepository;
    private final MesaMapper mesaMapper;

    @Transactional(readOnly = true)
    public List<MesaResponse> listarTodas() {
        return mesaRepository.findAllByOrderByNumeroAsc().stream()
                .map(this::construirRespuestaMesa)
                .toList();
    }

    @Transactional
    public MesaResponse crearMesa(GuardarMesaRequest request) {
        if (mesaRepository.existsByNumero(request.getNumero())) {
            throw new IllegalArgumentException(
                    "Ya existe una mesa registrada con el número " + request.getNumero());
        }

        String id = String.format("M%02d", request.getNumero());
        if (mesaRepository.existsById(id)) {
            throw new IllegalArgumentException("Ya existe una mesa con el código " + id);
        }

        Mesa mesa = new Mesa();
        mesa.setId(id);
        mesa.setNumero(request.getNumero());
        mesa.setCapacidad(request.getCapacidad());
        mesa.setEstado(
                request.getEstado() != null && !request.getEstado().isBlank()
                        ? request.getEstado().trim()
                        : ESTADO_DISPONIBLE_DEFAULT
        );
        mesa.setMesero(resolverMesero(request.getMeseroId()));
        return construirRespuestaMesa(mesaRepository.save(mesa));
    }

    @Transactional
    public MesaResponse actualizarMesa(String id, GuardarMesaRequest request) {
        Mesa mesa = buscarMesaPorId(id);
        mesa.setCapacidad(request.getCapacidad());

        if (request.getEstado() != null && !request.getEstado().isBlank()) {
            mesa.setEstado(request.getEstado().trim());
        }
        if (request.getMeseroId() != null) {
            mesa.setMesero(resolverMesero(request.getMeseroId()));
        }
        return construirRespuestaMesa(mesaRepository.save(mesa));
    }

    @Transactional
    public void eliminarMesa(String id) {
        Mesa mesa = buscarMesaPorId(id);
        if (!esEstadoLibre(mesa.getEstado())) {
            throw new IllegalArgumentException(
                    "No se puede eliminar una mesa que está ocupada o en servicio. Libérala primero.");
        }
        if (!ordenComandaRepository.findByMesaId(id).isEmpty()) {
            throw new IllegalArgumentException(
                    "No se puede eliminar esta mesa porque tiene comandas registradas en el historial.");
        }

        botonRepository.findByMesaId(id).ifPresent(boton -> {
            boton.setMesa(null);
            botonRepository.save(boton);
        });
        mesaRepository.delete(mesa);
    }

    @Transactional
    public MesaResponse cambiarEstado(String id, String nuevoEstado) {
        Mesa mesa = buscarMesaPorId(id);
        mesa.setEstado(nuevoEstado.toUpperCase());
        return construirRespuestaMesa(mesaRepository.save(mesa));
    }

    private Mesa buscarMesaPorId(String id) {
        return mesaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Mesa no encontrada con ID: " + id));
    }

    private Usuario resolverMesero(String meseroId) {
        if (meseroId == null || meseroId.isBlank()) {
            return null;
        }
        return usuarioRepository.findById(meseroId.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Mesero no encontrado con ID: " + meseroId));
    }

    private boolean esEstadoLibre(String estado) {
        return estado == null
                || "LIBRE".equalsIgnoreCase(estado)
                || ESTADO_DISPONIBLE_DEFAULT.equalsIgnoreCase(estado)
                || "Reservada".equalsIgnoreCase(estado);
    }

    private MesaResponse construirRespuestaMesa(Mesa mesa) {
        OrdenComanda comandaActiva = null;
        if (!"LIBRE".equalsIgnoreCase(mesa.getEstado())
                && !ESTADO_DISPONIBLE_DEFAULT.equalsIgnoreCase(mesa.getEstado())) {
            List<OrdenComanda> comandas = ordenComandaRepository.findByMesaIdOrderByFechaDesc(mesa.getId());
            if (!comandas.isEmpty()) {
                comandaActiva = comandas.get(0);
            }
        }
        return mesaMapper.toResponse(mesa, comandaActiva);
    }
}
