package com.holacafe.mapper;

import com.holacafe.dto.MesaResponse;
import com.holacafe.model.Mesa;
import com.holacafe.model.OrdenComanda;
import org.springframework.stereotype.Component;
import java.math.BigDecimal;

@Component
public class MesaMapper {

    public MesaResponse toResponse(Mesa mesa, OrdenComanda comandaActiva) {
        String meseroNombre = (mesa.getMesero() != null) ? mesa.getMesero().getNombre() : null;
        String meseroId = (mesa.getMesero() != null) ? mesa.getMesero().getId() : null;
        String comandaId = null;
        BigDecimal comandaTotal = BigDecimal.ZERO;

        if (comandaActiva != null
                && !"PAGADA".equalsIgnoreCase(comandaActiva.getEstado())
                && !"CANCELADA".equalsIgnoreCase(comandaActiva.getEstado())) {
            comandaId = comandaActiva.getId();
            comandaTotal = comandaActiva.getTotal();
        }

        return new MesaResponse(
                mesa.getId(),
                mesa.getNumero(),
                mesa.getCapacidad(),
                mesa.getEstado(),
                meseroId,
                meseroNombre,
                comandaId,
                comandaTotal
        );
    }
}
