package com.holacafe.controller;

import com.holacafe.dto.RegistrarCobroRequest;
import com.holacafe.dto.TicketRevisionResponse;
import com.holacafe.service.ComandaService;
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
@RequestMapping("/comandas")
@RequiredArgsConstructor
public class ComandaController {

    private final ComandaService comandaService;

    @PostMapping("/registrar-cobro")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMINISTRADOR', 'ROLE_MESERO')")
    public ResponseEntity<TicketRevisionResponse> registrarCobro(
            @Valid @RequestBody RegistrarCobroRequest request,
            Authentication authentication) {
        String correo = authentication != null ? authentication.getName() : null;
        TicketRevisionResponse respuesta = comandaService.registrarCobro(request, correo);
        return ResponseEntity.status(HttpStatus.CREATED).body(respuesta);
    }

    @GetMapping("/tickets-dia")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMINISTRADOR', 'ROLE_MESERO')")
    public ResponseEntity<List<TicketRevisionResponse>> listarTicketsPorDia(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fecha) {
        return ResponseEntity.ok(comandaService.listarTicketsPorFecha(fecha));
    }

    @PatchMapping("/{id}/revisar")
    @PreAuthorize("hasAuthority('ROLE_ADMINISTRADOR')")
    public ResponseEntity<TicketRevisionResponse> alternarRevisado(@PathVariable String id) {
        return ResponseEntity.ok(comandaService.alternarRevisado(id));
    }

    @PatchMapping("/detalles/{detalleId}/completar")
    @PreAuthorize("hasAnyAuthority('ROLE_COCINERO', 'ROLE_ADMINISTRADOR')")
    public ResponseEntity<Void> marcarPlatillo(
            @PathVariable Integer detalleId,
            @RequestParam boolean completado) {
        comandaService.marcarPlatilloCompletado(detalleId, completado);
        return ResponseEntity.noContent().build();
    }
}
