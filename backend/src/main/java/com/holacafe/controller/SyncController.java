package com.holacafe.controller;

import com.holacafe.dto.SyncUpdateRequest;
import com.holacafe.service.SyncService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/sync")
@RequiredArgsConstructor
public class SyncController {

    private final SyncService syncService;

    @GetMapping
    public ResponseEntity<Map<String, Object>> obtenerEstado(
            @RequestParam(defaultValue = "0") long sinceVersion) {
        return ResponseEntity.ok(syncService.obtenerCambios(sinceVersion));
    }

    @PutMapping
    public ResponseEntity<Map<String, Object>> actualizarEstado(
            @Valid @RequestBody SyncUpdateRequest request) {
        return ResponseEntity.ok(syncService.guardarCambios(request.getCambios()));
    }
}
