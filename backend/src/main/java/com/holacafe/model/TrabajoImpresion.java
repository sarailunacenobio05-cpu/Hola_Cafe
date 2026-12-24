package com.holacafe.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "cola_impresion")
@Getter
@Setter
@NoArgsConstructor
public class TrabajoImpresion {

    @Id
    @Column(length = 36)
    private String id;

    @Column(nullable = false, length = 20)
    private String tipo = "THERMAL";

    @Column(nullable = false, length = 50)
    private String folio = "";

    @Column(name = "solicitado_por", nullable = false, length = 100)
    private String solicitadoPor = "Mesero";

    @Column(name = "payload_json", nullable = false, columnDefinition = "LONGTEXT")
    private String payloadJson;

    @Column(nullable = false, length = 20)
    private String estado = "PENDIENTE";

    @Column(name = "creado_en", nullable = false)
    private LocalDateTime creadoEn;

    @Column(name = "impreso_en")
    private LocalDateTime impresoEn;
}
