package com.holacafe.mapper;

import com.holacafe.dto.AlertaResponse;
import com.holacafe.model.Alerta;
import org.springframework.stereotype.Component;

@Component
public class AlertaMapper {

    public AlertaResponse toResponse(Alerta alerta) {
        String dispositivoId = (alerta.getBoton() != null) ? alerta.getBoton().getId() : null;
        String mesaId = (alerta.getMesa() != null) ? alerta.getMesa().getId() : null;
        Integer mesaNumero = (alerta.getMesa() != null) ? alerta.getMesa().getNumero() : null;
        String usuarioId = (alerta.getUsuario() != null) ? alerta.getUsuario().getId() : null;
        return new AlertaResponse(
                alerta.getId(),
                dispositivoId,
                mesaId,
                mesaNumero,
                usuarioId,
                alerta.getEstado(),
                alerta.getFecha()
        );
    }
}
