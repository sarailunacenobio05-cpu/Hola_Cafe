package com.holacafe.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TrabajoImpresionDTO {
    private String id;
    private String tipo;
    private String folio;
    private String solicitadoPor;
    private String payloadJson;
    private String estado;
    private String creadoEn;
}
