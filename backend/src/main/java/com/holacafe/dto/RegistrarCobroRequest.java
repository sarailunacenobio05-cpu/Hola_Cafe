package com.holacafe.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
public class RegistrarCobroRequest {

    @NotBlank(message = "El ID de mesa es obligatorio")
    private String mesaId;

    @NotNull(message = "El folio es obligatorio")
    private Integer folio;

    private BigDecimal subtotal;
    private BigDecimal descuentoPorcentaje;
    private BigDecimal propina;
    private BigDecimal total;
    private String metodoPago;
    private List<ItemCobro> items;

    @Data
    public static class ItemCobro {
        private String productoId;
        private Integer cantidad;
        private BigDecimal precioUnitario;
        private String notas;
    }
}
