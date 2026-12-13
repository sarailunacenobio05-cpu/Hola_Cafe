package com.holacafe.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;
import java.util.Map;

@Data
public class SyncUpdateRequest {
    @NotNull(message = "Falta el objeto 'cambios'")
    private Map<String, Object> cambios;
}
