package com.holacafe.mapper;

import com.holacafe.dto.CorteCajaResponse;
import com.holacafe.model.CorteCaja;
import org.springframework.stereotype.Component;

@Component
public class CorteCajaMapper {

    public CorteCajaResponse toResponse(CorteCaja corte) {
        String responsableNombre = (corte.getResponsable() != null) ? corte.getResponsable().getNombre() : "N/A";
        String responsableId = (corte.getResponsable() != null) ? corte.getResponsable().getId() : null;
        return new CorteCajaResponse(
                corte.getFolio(),
                responsableId,
                responsableNombre,
                corte.getTotalVentas(),
                corte.getMontoEfectivo(),
                corte.getMontoTarjeta(),
                corte.getMontoTransferenciaQr(),
                corte.getTotalTickets(),
                corte.getObservaciones(),
                corte.getFecha()
        );
    }
}
