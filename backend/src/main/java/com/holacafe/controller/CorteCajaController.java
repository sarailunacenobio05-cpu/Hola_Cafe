package com.holacafe.controller;

import com.holacafe.dto.CorteCajaResponse;
import com.holacafe.dto.PagedResponse;
import com.holacafe.dto.RegistrarCorteRequest;
import com.holacafe.service.CorteCajaService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/cortes-caja")
@RequiredArgsConstructor
public class CorteCajaController {

    private final CorteCajaService corteCajaService;

    @GetMapping
    @PreAuthorize("hasAuthority('ROLE_ADMINISTRADOR')")
    public ResponseEntity<List<CorteCajaResponse>> listarCortes(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fecha) {
        return ResponseEntity.ok(corteCajaService.listar(fecha));
    }

    @GetMapping("/paginado")
    @PreAuthorize("hasAuthority('ROLE_ADMINISTRADOR')")
    public ResponseEntity<PagedResponse<CorteCajaResponse>> listarPaginado(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "5") int size,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fecha) {
        return ResponseEntity.ok(corteCajaService.listarPaginado(page, size, fecha));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('ROLE_ADMINISTRADOR')")
    public ResponseEntity<CorteCajaResponse> registrarCorte(
            @Valid @RequestBody RegistrarCorteRequest request,
            Authentication authentication) {
        CorteCajaResponse corte = corteCajaService.registrarCorte(request, authentication.getName());
        return ResponseEntity.status(HttpStatus.CREATED).body(corte);
    }
}
