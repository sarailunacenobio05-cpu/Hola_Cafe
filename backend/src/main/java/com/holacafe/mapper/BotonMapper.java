package com.holacafe.mapper;

import com.holacafe.dto.BotonResponse;
import com.holacafe.model.Boton;
import org.springframework.stereotype.Component;

@Component
public class BotonMapper {

    public BotonResponse toResponse(Boton boton) {
        String mesaId = (boton.getMesa() != null) ? boton.getMesa().getId() : null;
        Integer mesaNumero = (boton.getMesa() != null) ? boton.getMesa().getNumero() : null;
        return new BotonResponse(
                boton.getId(),
                boton.getNombre(),
                mesaId,
                mesaNumero,
                boton.getBateria(),
                boton.getEstado()
        );
    }
}
