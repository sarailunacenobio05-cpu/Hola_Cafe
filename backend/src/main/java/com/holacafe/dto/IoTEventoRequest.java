package com.holacafe.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.Data;

@Data
public class IoTEventoRequest {
    private String mesa;
    private String botonId;
    private String estado;

    @Min(value = 0, message = "La batería no puede ser menor a 0")
    @Max(value = 100, message = "La batería no puede ser mayor a 100")
    private Integer bateria;
}
