package com.holacafe.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class PushNotificarRequest {

    @NotBlank(message = "El título es obligatorio")
    private String titulo;

    @NotBlank(message = "El mensaje es obligatorio")
    private String mensaje;

    private String url;
    private String tag;
}
