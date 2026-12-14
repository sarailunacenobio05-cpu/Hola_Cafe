package com.holacafe.controller;

import com.holacafe.dto.PushNotificarRequest;
import com.holacafe.dto.PushSuscripcionRequest;
import com.holacafe.service.WebPushService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/push")
@RequiredArgsConstructor
public class PushController {

    private final WebPushService webPushService;

    @GetMapping("/vapid-public-key")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, String>> obtenerPublicKey() {
        return ResponseEntity.ok(Map.of("publicKey", webPushService.getVapidPublicKey()));
    }

    @PostMapping("/suscribir")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMINISTRADOR', 'ROLE_MESERO')")
    public ResponseEntity<Map<String, Object>> suscribir(
            @Valid @RequestBody PushSuscripcionRequest request,
            Authentication auth) {
        String fallback = auth != null ? auth.getName() : null;
        webPushService.suscribir(request, fallback);
        return ResponseEntity.ok(Map.of("suscrito", true));
    }

    @PostMapping("/desuscribir")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> desuscribir(@RequestBody Map<String, String> body) {
        webPushService.desuscribir(body != null ? body.get("endpoint") : null);
        return ResponseEntity.ok(Map.of("desuscrito", true));
    }

    @PostMapping("/notificar-meseros")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMINISTRADOR', 'ROLE_COCINERO', 'ROLE_MESERO')")
    public ResponseEntity<Map<String, Object>> notificarMeseros(
            @Valid @RequestBody PushNotificarRequest request) {
        webPushService.notificarMeseros(
                request.getTitulo(),
                request.getMensaje(),
                request.getUrl(),
                request.getTag());
        return ResponseEntity.ok(Map.of("enviado", true));
    }
}
