package com.holacafe.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class EncolarImpresionRequest {

    @NotBlank(message = "El tipo de impresión es obligatorio")
    private String tipo; // THERMAL | REVISION | CORTE

    private String folio;

    private String solicitadoPor;

    @NotBlank(message = "El contenido del ticket es obligatorio")
    private String payloadJson;
}
