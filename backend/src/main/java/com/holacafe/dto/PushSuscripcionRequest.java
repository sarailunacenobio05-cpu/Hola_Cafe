package com.holacafe.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class PushSuscripcionRequest {

    @NotBlank(message = "El endpoint de suscripción es obligatorio")
    private String endpoint;

    @NotBlank(message = "La clave p256dh es obligatoria")
    private String p256dh;

    @NotBlank(message = "La clave auth es obligatoria")
    private String auth;

    private String usuarioId;
    private String rol;
}
