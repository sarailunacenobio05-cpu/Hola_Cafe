package com.holacafe.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class GuardarMesaRequest {

    @NotNull(message = "El número de mesa es obligatorio")
    @Min(value = 1, message = "El número de mesa debe ser mayor o igual a 1")
    @Max(value = 99, message = "El número de mesa no puede superar 99")
    private Integer numero;

    @NotNull(message = "La capacidad es obligatoria")
    @Min(value = 1, message = "La capacidad mínima es 1 persona")
    @Max(value = 30, message = "La capacidad máxima es 30 personas")
    private Integer capacidad;

    private String estado;

    private String meseroId;
}
