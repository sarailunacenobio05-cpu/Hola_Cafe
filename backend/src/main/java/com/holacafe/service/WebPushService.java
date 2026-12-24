package com.holacafe.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.holacafe.dto.PushSuscripcionRequest;
import com.holacafe.model.PushSuscripcion;
import com.holacafe.repositories.PushSuscripcionRepository;
import com.holacafe.util.DateRangeHelper;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import nl.martijndwars.webpush.Encoding;
import nl.martijndwars.webpush.Notification;
import nl.martijndwars.webpush.PushService;
import nl.martijndwars.webpush.Urgency;
import org.apache.http.HttpResponse;
import org.apache.http.util.EntityUtils;
import org.bouncycastle.jce.provider.BouncyCastleProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.Security;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

@Slf4j
@Service
@RequiredArgsConstructor
public class WebPushService {

    private final PushSuscripcionRepository pushSuscripcionRepository;
    private final ObjectMapper objectMapper;

    @Value("${webpush.vapid.public-key:}")
    private String vapidPublicKey;

    @Value("${webpush.vapid.private-key:}")
    private String vapidPrivateKey;

    @Value("${webpush.vapid.subject:mailto:admin.holacafe@gmail.com}")
    private String vapidSubject;

    private PushService pushService;

    @PostConstruct
    public void init() {
        if (Security.getProvider(BouncyCastleProvider.PROVIDER_NAME) == null) {
            Security.addProvider(new BouncyCastleProvider());
        }
        if (vapidPublicKey != null && !vapidPublicKey.isBlank()
                && vapidPrivateKey != null && !vapidPrivateKey.isBlank()) {
            try {
                this.pushService = new PushService(vapidPublicKey.trim(), vapidPrivateKey.trim(), vapidSubject.trim());
                log.info("WebPushService inicializado correctamente con VAPID.");
            } catch (Exception e) {
                log.error("No se pudo inicializar WebPushService: {}", e.getMessage());
            }
        }
    }

    public String getVapidPublicKey() {
        return vapidPublicKey != null ? vapidPublicKey.trim() : "";
    }

    @Transactional
    public void suscribir(PushSuscripcionRequest req, String usuarioFallback) {
        LocalDateTime ahora = DateRangeHelper.ahoraMexico();
        PushSuscripcion entity = pushSuscripcionRepository.findByEndpoint(req.getEndpoint())
                .orElseGet(PushSuscripcion::new);

        entity.setEndpoint(req.getEndpoint().trim());
        entity.setP256dh(req.getP256dh().trim());
        entity.setAuth(req.getAuth().trim());
        entity.setUsuarioId(
                (req.getUsuarioId() != null && !req.getUsuarioId().isBlank())
                        ? req.getUsuarioId().trim()
                        : usuarioFallback);
        entity.setRol(
                (req.getRol() != null && !req.getRol().isBlank())
                        ? req.getRol().trim()
                        : "Mesero");
        if (entity.getCreadoEn() == null) {
            entity.setCreadoEn(ahora);
        }
        entity.setActualizadoEn(ahora);

        pushSuscripcionRepository.save(entity);
    }

    @Transactional
    public void desuscribir(String endpoint) {
        if (endpoint == null || endpoint.isBlank()) return;
        pushSuscripcionRepository.deleteByEndpoint(endpoint.trim());
    }

    public void notificarMeseros(String titulo, String mensaje, String url, String tag) {
        if (pushService == null) {
            log.warn("WebPushService no configurado (faltan claves VAPID); se omite envío push.");
            return;
        }

        List<PushSuscripcion> suscripciones = pushSuscripcionRepository.findByRolIn(
                List.of("Mesero", "ROLE_MESERO", "Administrador", "ROLE_ADMINISTRADOR"));
        if (suscripciones.isEmpty()) {
            log.info("Web Push '{}': no hay dispositivos suscritos en push_suscripciones.", titulo);
            return;
        }

        log.info("Enviando Web Push '{}' a {} suscripción(es).", titulo, suscripciones.size());
        CompletableFuture.runAsync(() -> enviarLote(suscripciones, titulo, mensaje, url, tag));
    }

    private void enviarLote(
            List<PushSuscripcion> suscripciones,
            String titulo,
            String mensaje,
            String url,
            String tag) {
        String payloadJson;
        try {
            payloadJson = objectMapper.writeValueAsString(Map.of(
                    "title", titulo != null ? titulo : "¡Hola, Café!",
                    "body", mensaje != null ? mensaje : "Tienes una nueva alerta en salón.",
                    "url", (url != null && !url.isBlank()) ? url : "/mesas",
                    "tag", (tag != null && !tag.isBlank()) ? tag : "holacafe-alerta"));
        } catch (Exception e) {
            log.warn("Error serializando payload Web Push: {}", e.getMessage());
            return;
        }

        byte[] payloadBytes = payloadJson.getBytes(java.nio.charset.StandardCharsets.UTF_8);

        for (PushSuscripcion sub : suscripciones) {
            try {
                Notification notification = Notification.builder()
                        .endpoint(sub.getEndpoint())
                        .userPublicKey(sub.getP256dh())
                        .userAuth(sub.getAuth())
                        .payload(payloadBytes)
                        .ttl(300)
                        .urgency(Urgency.HIGH)
                        .build();
                HttpResponse response = pushService.send(notification, Encoding.AES128GCM);
                int code = response != null && response.getStatusLine() != null
                        ? response.getStatusLine().getStatusCode()
                        : 0;
                if (code == 404 || code == 410) {
                    log.info("Suscripción Web Push expirada (HTTP {}), eliminando ID {}.", code, sub.getId());
                    pushSuscripcionRepository.deleteById(sub.getId());
                } else if (code < 200 || code >= 300) {
                    String body = response != null && response.getEntity() != null
                            ? EntityUtils.toString(response.getEntity())
                            : "";
                    log.warn("Web Push rechazado (HTTP {}) para {}: {}", code, sub.getEndpoint(), body);
                }
            } catch (Exception e) {
                log.warn("Error enviando Web Push a {}: {}", sub.getEndpoint(), e.getMessage());
            }
        }
    }
}
