package com.holacafe.controller;

import com.holacafe.dto.EncolarImpresionRequest;
import com.holacafe.dto.TrabajoImpresionDTO;
import com.holacafe.service.ImpresionColaService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/impresion")
@RequiredArgsConstructor
public class ImpresionController {

    private final ImpresionColaService impresionColaService;

    @PostMapping("/encolar")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMINISTRADOR', 'ROLE_MESERO')")
    public ResponseEntity<TrabajoImpresionDTO> encolar(
            @Valid @RequestBody EncolarImpresionRequest request,
            Authentication auth) {
        String fallback = auth != null ? auth.getName() : "Mesero";
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(impresionColaService.encolar(request, fallback));
    }

    @GetMapping("/pendientes")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMINISTRADOR', 'ROLE_MESERO', 'ROLE_COCINERO')")
    public ResponseEntity<List<TrabajoImpresionDTO>> listarPendientes() {
        return ResponseEntity.ok(impresionColaService.listarPendientes());
    }

    @PatchMapping("/{id}/completar")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMINISTRADOR', 'ROLE_MESERO', 'ROLE_COCINERO')")
    public ResponseEntity<Map<String, Object>> completar(@PathVariable String id) {
        boolean ok = impresionColaService.marcarCompletado(id);
        return ResponseEntity.ok(Map.of("id", id, "completado", ok));
    }
}
