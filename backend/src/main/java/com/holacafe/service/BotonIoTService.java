package com.holacafe.service;

import com.holacafe.dto.BotonResponse;
import com.holacafe.dto.GuardarBotonRequest;
import com.holacafe.dto.PagedResponse;
import com.holacafe.exception.ResourceNotFoundException;
import com.holacafe.mapper.BotonMapper;
import com.holacafe.model.Boton;
import com.holacafe.model.Mesa;
import com.holacafe.repositories.BotonRepository;
import com.holacafe.repositories.MesaRepository;
import com.holacafe.util.PaginationHelper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class BotonIoTService {

    private final BotonRepository botonRepository;
    private final MesaRepository mesaRepository;
    private final BotonMapper botonMapper;

    @Transactional(readOnly = true)
    public List<BotonResponse> listarFiltrados(String search, String estado) {
        return botonRepository.findAll().stream()
                .map(botonMapper::toResponse)
                .filter(b -> coincideBusqueda(b, search))
                .filter(b -> coincideEstado(b, estado))
                .toList();
    }

    @Transactional(readOnly = true)
    public PagedResponse<BotonResponse> listarPaginado(int page, int size, String search, String estado) {
        return PaginationHelper.paginar(listarFiltrados(search, estado), page, size);
    }

    @Transactional
    public BotonResponse crearBoton(GuardarBotonRequest request) {
        String idLimpio = request.getId().trim().toUpperCase();
        if (botonRepository.existsById(idLimpio)) {
            throw new IllegalArgumentException("Ya existe un botón registrado con el ID: " + idLimpio);
        }

        Boton boton = new Boton();
        boton.setId(idLimpio);
        boton.setNombre(request.getNombre().trim());
        boton.setBateria(request.getBateria() != null ? request.getBateria() : 100);
        boton.setEstado(
                request.getEstado() != null && !request.getEstado().isBlank()
                        ? request.getEstado().trim()
                        : "En línea"
        );
        asignarMesaSiExiste(boton, request.getMesaId());
        return botonMapper.toResponse(botonRepository.save(boton));
    }

    @Transactional
    public BotonResponse actualizarBoton(String id, GuardarBotonRequest request) {
        Boton boton = buscarBotonPorId(id);
        boton.setNombre(request.getNombre().trim());
        asignarMesaSiExiste(boton, request.getMesaId());

        if (request.getBateria() != null) {
            boton.setBateria(request.getBateria());
        }
        if (request.getEstado() != null && !request.getEstado().isBlank()) {
            boton.setEstado(request.getEstado().trim());
        }

        return botonMapper.toResponse(botonRepository.save(boton));
    }

    @Transactional
    public void eliminarBoton(String id) {
        botonRepository.delete(buscarBotonPorId(id));
    }

    private Boton buscarBotonPorId(String id) {
        return botonRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Botón no encontrado con ID: " + id));
    }

    private void asignarMesaSiExiste(Boton boton, String mesaId) {
        if (mesaId != null && !mesaId.isBlank()) {
            Mesa mesa = mesaRepository.findById(mesaId.trim())
                    .orElseThrow(() -> new ResourceNotFoundException("Mesa no encontrada con ID: " + mesaId));
            boton.setMesa(mesa);
        } else {
            boton.setMesa(null);
        }
    }

    private boolean coincideBusqueda(BotonResponse b, String search) {
        if (search == null || search.isBlank()) return true;
        String q = search.trim().toLowerCase();
        return b.getId().toLowerCase().contains(q)
                || (b.getNombre() != null && b.getNombre().toLowerCase().contains(q))
                || (b.getMesaId() != null && b.getMesaId().toLowerCase().contains(q));
    }

    private boolean coincideEstado(BotonResponse b, String estado) {
        if (estado == null || estado.isBlank() || "Todos".equalsIgnoreCase(estado)) return true;
        String estadoVisual = resolverEstadoVisual(b);
        return estadoVisual.equalsIgnoreCase(estado.trim())
                || (b.getEstado() != null && b.getEstado().equalsIgnoreCase(estado.trim()));
    }

    private String resolverEstadoVisual(BotonResponse b) {
        if ("Sin conexión".equalsIgnoreCase(b.getEstado())) return "Sin conexión";
        int bat = b.getBateria() != null ? b.getBateria() : 100;
        if (bat <= 10) return "Batería crítica";
        if (bat <= 25) return "Batería baja";
        if ("ONLINE".equalsIgnoreCase(b.getEstado()) || "En línea".equalsIgnoreCase(b.getEstado())) {
            return "En línea";
        }
        return "Sin conexión";
    }
}
