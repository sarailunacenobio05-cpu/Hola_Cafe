package com.holacafe.service;

import com.holacafe.dto.AlertaResponse;
import com.holacafe.dto.IoTEventoRequest;
import com.holacafe.exception.ResourceNotFoundException;
import com.holacafe.mapper.AlertaMapper;
import com.holacafe.model.Alerta;
import com.holacafe.model.Boton;
import com.holacafe.model.Mesa;
import com.holacafe.repositories.AlertaRepository;
import com.holacafe.repositories.BotonRepository;
import com.holacafe.repositories.MesaRepository;
import com.holacafe.util.DateRangeHelper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AlertaMesaService {

    private final AlertaRepository alertaRepository;
    private final MesaRepository mesaRepository;
    private final BotonRepository botonRepository;
    private final AlertaMapper alertaMapper;
    private final WebPushService webPushService;

    @Transactional(readOnly = true)
    public List<AlertaResponse> listarAlertasActivas() {
        return alertaRepository.findByEstadoTrue().stream()
                .map(alertaMapper::toResponse)
                .toList();
    }

    @Transactional
    public AlertaResponse atenderAlerta(Integer alertaId) {
        Alerta alerta = alertaRepository.findById(alertaId)
                .orElseThrow(() -> new ResourceNotFoundException("Alerta no encontrada con ID: " + alertaId));
        alerta.setEstado(false);
        AlertaResponse respuesta = alertaMapper.toResponse(alerta);

        if (alerta.getMesa() != null) {
            List<Alerta> activasMesa = alertaRepository.findByMesaIdAndEstadoTrue(alerta.getMesa().getId());
            if (!activasMesa.isEmpty()) {
                alertaRepository.deleteAll(activasMesa);
            }
        }
        if (alertaRepository.existsById(alertaId)) {
            alertaRepository.deleteById(alertaId);
        }
        return respuesta;
    }

    @Transactional
    public AlertaResponse registrarLlamada(String mesaId) {
        Mesa mesa = mesaRepository.findById(mesaId)
                .orElseThrow(() -> new ResourceNotFoundException("Mesa no encontrada con ID: " + mesaId));
        Boton boton = botonRepository.findByMesaId(mesaId)
                .orElseThrow(() -> new ResourceNotFoundException("No hay botón IoT asignado a la mesa: " + mesaId));

        return crearOActualizarAlertaActiva(mesa, boton);
    }

    @Transactional
    public AlertaResponse registrarEventoIoT(IoTEventoRequest request) {
        if (request == null || (request.getMesa() == null && request.getBotonId() == null)) {
            throw new IllegalArgumentException("Se requiere el número o ID de mesa (o botonId).");
        }

        Mesa mesa = resolverMesaDesdeEvento(request.getMesa());
        Boton boton = resolverBotonDesdeEvento(request.getBotonId(), mesa);
        if (mesa == null && boton != null) {
            mesa = boton.getMesa();
        }
        if (mesa == null || boton == null) {
            throw new ResourceNotFoundException("No se pudo asociar mesa y botón IoT para la alerta.");
        }

        if (request.getBateria() != null) {
            boton.setBateria(Math.max(0, Math.min(100, request.getBateria())));
        }
        boton.setEstado("En línea");
        botonRepository.save(boton);

        return crearOActualizarAlertaActiva(mesa, boton);
    }

    private Mesa resolverMesaDesdeEvento(String rawMesaParam) {
        if (rawMesaParam == null || rawMesaParam.isBlank()) return null;
        String rawMesa = rawMesaParam.trim();
        if (rawMesa.matches("\\d+")) {
            return mesaRepository.findByNumero(Integer.parseInt(rawMesa))
                    .orElseThrow(() -> new ResourceNotFoundException("Mesa no encontrada con número: " + rawMesa));
        }

        Mesa mesa = mesaRepository.findById(rawMesa).orElse(null);
        if (mesa == null && rawMesa.toUpperCase().startsWith("M") && rawMesa.substring(1).matches("\\d+")) {
            mesa = mesaRepository.findByNumero(Integer.parseInt(rawMesa.substring(1))).orElse(null);
        }
        if (mesa == null) {
            throw new ResourceNotFoundException("Mesa no encontrada: " + rawMesa);
        }
        return mesa;
    }

    private Boton resolverBotonDesdeEvento(String rawBotonId, Mesa mesa) {
        if (rawBotonId != null && !rawBotonId.isBlank()) {
            return botonRepository.findById(rawBotonId.trim())
                    .orElseThrow(() -> new ResourceNotFoundException("Botón no encontrado con ID: " + rawBotonId));
        }
        if (mesa == null) return null;

        Boton existente = botonRepository.findByMesaId(mesa.getId()).orElse(null);
        if (existente != null) return existente;

        String autoId = String.format("BOT-M%02d", mesa.getNumero());
        Boton boton = botonRepository.findById(autoId).orElseGet(Boton::new);
        boton.setId(autoId);
        if (boton.getNombre() == null || boton.getNombre().isBlank()) {
            boton.setNombre(String.format("Botón de Mesa %02d", mesa.getNumero()));
        }
        boton.setMesa(mesa);
        return boton;
    }

    private AlertaResponse crearOActualizarAlertaActiva(Mesa mesa, Boton boton) {
        List<Alerta> activas = alertaRepository.findByMesaIdAndEstadoTrue(mesa.getId());
        LocalDateTime ahoraMx = DateRangeHelper.ahoraMexico();
        Alerta guardada;
        if (!activas.isEmpty()) {
            Alerta existente = activas.get(0);
            existente.setFecha(ahoraMx);
            guardada = alertaRepository.save(existente);
        } else {
            Alerta alerta = new Alerta();
            alerta.setBoton(boton);
            alerta.setMesa(mesa);
            alerta.setEstado(true);
            alerta.setFecha(ahoraMx);
            guardada = alertaRepository.save(alerta);
        }

        String mesaLabel = String.format("Mesa %02d", mesa.getNumero());
        webPushService.notificarMeseros(
                "Llamado en " + mesaLabel,
                "Un cliente presionó el botón físico de asistencia en " + mesaLabel + ".",
                "/mesas",
                "iot-" + mesa.getId());

        return alertaMapper.toResponse(guardada);
    }
}
