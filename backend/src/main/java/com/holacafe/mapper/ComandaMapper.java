package com.holacafe.mapper;

import com.holacafe.dto.TicketRevisionResponse;
import com.holacafe.model.OrdenComanda;
import org.springframework.stereotype.Component;
import java.util.List;

@Component
public class ComandaMapper {

    public TicketRevisionResponse toTicketRevisionResponse(OrdenComanda orden) {
        List<TicketRevisionResponse.LineaDetalleResponse> lineas = orden.getDetalles()
                .stream()
                .map(d -> new TicketRevisionResponse.LineaDetalleResponse(
                        d.getId(),
                        d.getProducto().getNombre(),
                        d.getOpcion() != null ? d.getOpcion().getNombre() : null,
                        d.getCantidad(),
                        d.getPrecioUnitario(),
                        d.getSubtotal(),
                        d.getNotas(),
                        d.getCompletado()
                ))
                .toList();

        String mesa = orden.getMesa().getNumero() != null
                ? String.format("%02d", orden.getMesa().getNumero())
                : orden.getMesa().getId();

        return new TicketRevisionResponse(
                orden.getId(),
                orden.getFolio(),
                mesa,
                orden.getMesero().getNombre(),
                orden.getEstado(),
                orden.getMetodoPago(),
                orden.getSubtotal(),
                orden.getDescuentoPorcentaje(),
                orden.getPropina(),
                orden.getTotal(),
                orden.getRevisado(),
                orden.getFecha(),
                lineas
        );
    }
}
