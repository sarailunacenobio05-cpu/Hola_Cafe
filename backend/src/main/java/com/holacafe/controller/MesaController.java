package com.holacafe.controller;

import com.holacafe.dto.AlertaResponse;
import com.holacafe.dto.BotonResponse;
import com.holacafe.dto.GuardarBotonRequest;
import com.holacafe.dto.GuardarMesaRequest;
import com.holacafe.dto.IoTEventoRequest;
import com.holacafe.dto.MesaResponse;
import com.holacafe.dto.PagedResponse;
import com.holacafe.service.AlertaMesaService;
import com.holacafe.service.BotonIoTService;
import com.holacafe.service.MesaService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/mesas")
@RequiredArgsConstructor
public class MesaController {

    private final MesaService mesaService;
    private final BotonIoTService botonIoTService;
    private final AlertaMesaService alertaMesaService;

    @GetMapping
    @PreAuthorize("hasAnyAuthority('ROLE_ADMINISTRADOR', 'ROLE_MESERO')")
    public ResponseEntity<List<MesaResponse>> listarMesas() {
        return ResponseEntity.ok(mesaService.listarTodas());
    }

    @PostMapping
    @PreAuthorize("hasAuthority('ROLE_ADMINISTRADOR')")
    public ResponseEntity<MesaResponse> crearMesa(@Valid @RequestBody GuardarMesaRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(mesaService.crearMesa(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('ROLE_ADMINISTRADOR')")
    public ResponseEntity<MesaResponse> actualizarMesa(
            @PathVariable String id,
            @Valid @RequestBody GuardarMesaRequest request) {
        return ResponseEntity.ok(mesaService.actualizarMesa(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('ROLE_ADMINISTRADOR')")
    public ResponseEntity<Void> eliminarMesa(@PathVariable String id) {
        mesaService.eliminarMesa(id);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/estado")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMINISTRADOR', 'ROLE_MESERO')")
    public ResponseEntity<MesaResponse> cambiarEstado(
            @PathVariable String id,
            @RequestParam String estado) {
        return ResponseEntity.ok(mesaService.cambiarEstado(id, estado));
    }

    @GetMapping("/botones")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMINISTRADOR', 'ROLE_MESERO')")
    public ResponseEntity<List<BotonResponse>> listarBotones(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String estado) {
        return ResponseEntity.ok(botonIoTService.listarFiltrados(search, estado));
    }

    @GetMapping("/botones/paginado")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMINISTRADOR', 'ROLE_MESERO')")
    public ResponseEntity<PagedResponse<BotonResponse>> listarBotonesPaginado(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "8") int size,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String estado) {
        return ResponseEntity.ok(botonIoTService.listarPaginado(page, size, search, estado));
    }

    @PostMapping("/botones")
    @PreAuthorize("hasAuthority('ROLE_ADMINISTRADOR')")
    public ResponseEntity<BotonResponse> crearBoton(@Valid @RequestBody GuardarBotonRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(botonIoTService.crearBoton(request));
    }

    @PutMapping("/botones/{id}")
    @PreAuthorize("hasAuthority('ROLE_ADMINISTRADOR')")
    public ResponseEntity<BotonResponse> actualizarBoton(
            @PathVariable String id,
            @Valid @RequestBody GuardarBotonRequest request) {
        return ResponseEntity.ok(botonIoTService.actualizarBoton(id, request));
    }

    @DeleteMapping("/botones/{id}")
    @PreAuthorize("hasAuthority('ROLE_ADMINISTRADOR')")
    public ResponseEntity<Void> eliminarBoton(@PathVariable String id) {
        botonIoTService.eliminarBoton(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/alertas")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMINISTRADOR', 'ROLE_MESERO')")
    public ResponseEntity<List<AlertaResponse>> listarAlertasActivas() {
        return ResponseEntity.ok(alertaMesaService.listarAlertasActivas());
    }

    @PatchMapping("/alertas/{id}/atender")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMINISTRADOR', 'ROLE_MESERO')")
    public ResponseEntity<AlertaResponse> atenderAlerta(@PathVariable Integer id) {
        return ResponseEntity.ok(alertaMesaService.atenderAlerta(id));
    }

    @PostMapping("/{id}/llamar")
    public ResponseEntity<AlertaResponse> registrarLlamada(@PathVariable String id) {
        return ResponseEntity.ok(alertaMesaService.registrarLlamada(id));
    }

    @PostMapping("/iot/evento")
    public ResponseEntity<AlertaResponse> registrarEventoIoT(@Valid @RequestBody IoTEventoRequest request) {
        return ResponseEntity.ok(alertaMesaService.registrarEventoIoT(request));
    }
}
