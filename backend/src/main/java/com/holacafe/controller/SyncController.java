package com.holacafe.controller;

import com.holacafe.dto.SyncUpdateRequest;
import com.holacafe.service.SyncService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.web.bind.annotation.*;

import java.util.Arrays;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/sync")
@RequiredArgsConstructor
public class SyncController {

    private final SyncService syncService;

    @GetMapping
    public ResponseEntity<Map<String, Object>> obtenerEstado(
            @RequestParam(defaultValue = "0") long sinceVersion,
            @RequestParam(required = false) String keys) {
        Set<String> keysFiltro = null;
        if (keys != null && !keys.isBlank()) {
            keysFiltro = Arrays.stream(keys.split(","))
                    .map(String::trim)
                    .filter(s -> !s.isEmpty())
                    .collect(Collectors.toSet());
        }
        return ResponseEntity.ok(syncService.obtenerCambios(sinceVersion, keysFiltro));
    }

    @PutMapping
    public ResponseEntity<Map<String, Object>> actualizarEstado(
            @Valid @RequestBody SyncUpdateRequest request,
            Authentication authentication) {
        Set<String> roles = authentication == null
                ? Set.of()
                : authentication.getAuthorities().stream()
                        .map(GrantedAuthority::getAuthority)
                        .collect(Collectors.toSet());
        return ResponseEntity.ok(syncService.guardarCambios(request.getCambios(), roles));
    }
}
