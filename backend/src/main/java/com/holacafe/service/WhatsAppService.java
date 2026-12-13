package com.holacafe.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.holacafe.dto.EnviarWhatsAppRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@Slf4j
@RequiredArgsConstructor
public class WhatsAppService {

    private final ObjectMapper objectMapper;
    private final TicketPdfService ticketPdfService;

    @Value("${meta.whatsapp.token:}")
    private String accessToken;

    @Value("${meta.whatsapp.phone-number-id:}")
    private String phoneNumberId;

    @Value("${meta.whatsapp.api-version:v22.0}")
    private String apiVersion;

    @Value("${meta.whatsapp.template-name:}")
    private String templateName;

    @Value("${meta.whatsapp.template-lang:en_US}")
    private String templateLang;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(15))
            .build();

    public Map<String, Object> enviarMensajeWhatsApp(EnviarWhatsAppRequest request) {
        String numeroDestino = normalizarTelefono(request.getTelefono());
        Map<String, Object> respuesta = new HashMap<>();
        respuesta.put("destino", "+" + numeroDestino);

        if (!tieneCredencialesValidas()) {
            respuesta.put("enviado", false);
            respuesta.put("configurado", false);
            respuesta.put(
                    "mensaje",
                    "Configura meta.whatsapp.token y meta.whatsapp.phone-number-id en application.properties para enviar mensajes con Meta Cloud API."
            );
            return respuesta;
        }

        try {
            boolean usarPlantilla = templateName != null && !templateName.isBlank();
            boolean enviarComoPdf = !usarPlantilla && (request.getEnviarPdf() == null || request.getEnviarPdf());

            Map<String, Object> payload = crearPayloadBase(numeroDestino);
            String modoEnviado = completarPayloadMensaje(request, payload, respuesta, usarPlantilla, enviarComoPdf);

            String messageId = enviarPeticionMeta(payload);
            respuesta.put("enviado", true);
            respuesta.put("configurado", true);
            respuesta.put("modo", modoEnviado);
            respuesta.put("messageId", messageId);
            respuesta.put(
                    "mensaje",
                    "pdf".equals(modoEnviado)
                            ? "Ticket PDF enviado correctamente por WhatsApp a +" + numeroDestino
                            : "Ticket enviado correctamente por WhatsApp a +" + numeroDestino
            );
            return respuesta;
        } catch (IllegalArgumentException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new IllegalArgumentException("Error al conectar con Meta WhatsApp Cloud API: " + ex.getMessage());
        }
    }

    private String normalizarTelefono(String telefono) {
        String soloDigitos = telefono.replaceAll("\\D", "");
        if (soloDigitos.length() < 10) {
            throw new IllegalArgumentException("Ingresa un número de WhatsApp válido de al menos 10 dígitos.");
        }
        return (soloDigitos.length() == 10) ? "52" + soloDigitos : soloDigitos;
    }

    private boolean tieneCredencialesValidas() {
        return accessToken != null && !accessToken.isBlank()
                && !accessToken.contains("PLACEHOLDER")
                && phoneNumberId != null && !phoneNumberId.isBlank()
                && !phoneNumberId.contains("PLACEHOLDER");
    }

    private Map<String, Object> crearPayloadBase(String numeroDestino) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("messaging_product", "whatsapp");
        payload.put("recipient_type", "individual");
        payload.put("to", numeroDestino);
        return payload;
    }

    private String completarPayloadMensaje(
            EnviarWhatsAppRequest request,
            Map<String, Object> payload,
            Map<String, Object> respuesta,
            boolean usarPlantilla,
            boolean enviarComoPdf
    ) throws Exception {
        if (enviarComoPdf) {
            String fileName = construirNombreArchivoPdf(request.getFolio());
            byte[] pdfBytes = ticketPdfService.generarTicketPdf(request);
            String mediaId = subirPdfAMeta(pdfBytes, fileName);

            String caption = String.format(
                    "¡Hola, Café! ☕ Gracias por tu visita. Adjuntamos tu ticket %s (%s).",
                    request.getFolio() != null ? request.getFolio() : "",
                    request.getTotal() != null ? request.getTotal() : ""
            ).trim();

            payload.put("type", "document");
            Map<String, Object> document = new LinkedHashMap<>();
            document.put("id", mediaId);
            document.put("filename", fileName);
            document.put("caption", caption);
            payload.put("document", document);
            respuesta.put("filename", fileName);
            return "pdf";
        }

        if (usarPlantilla) {
            payload.put("type", "template");
            payload.put("template", construirPayloadPlantilla(request));
            return "template";
        }

        payload.put("type", "text");
        payload.put("text", Map.of("preview_url", false, "body", request.getMensaje()));
        return "text";
    }

    private String construirNombreArchivoPdf(String folio) {
        String folioLimpio = (folio != null && !folio.isBlank())
                ? folio.replaceAll("[^A-Za-z0-9_-]", "")
                : "Ticket";
        return "Ticket_HolaCafe_" + folioLimpio + ".pdf";
    }

    private Map<String, Object> construirPayloadPlantilla(EnviarWhatsAppRequest request) {
        Map<String, Object> template = new LinkedHashMap<>();
        template.put("name", templateName.trim());
        template.put("language", Map.of("code", templateLang.trim()));

        if (!"hello_world".equalsIgnoreCase(templateName.trim())) {
            Map<String, Object> bodyComponent = new LinkedHashMap<>();
            bodyComponent.put("type", "body");
            bodyComponent.put("parameters", List.of(
                    Map.of("type", "text", "text", safeVar(request.getFolio(), "N/A")),
                    Map.of("type", "text", "text", safeVar(request.getTotal(), "$0.00 MXN")),
                    Map.of("type", "text", "text", safeVar(request.getMesa(), "Mesa")),
                    Map.of("type", "text", "text", safeVar(request.getFecha(), "Hoy")),
                    Map.of("type", "text", "text", safeVar(request.getResumen(), "Consumo en ¡Hola, Café!"))
            ));
            template.put("components", List.of(bodyComponent));
        }
        return template;
    }

    private String enviarPeticionMeta(Map<String, Object> payload) throws Exception {
        String url = String.format(
                "https://graph.facebook.com/%s/%s/messages",
                apiVersion.trim(),
                phoneNumberId.trim()
        );

        HttpRequest httpRequest = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .timeout(Duration.ofSeconds(20))
                .header("Authorization", "Bearer " + accessToken.trim())
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(payload)))
                .build();

        HttpResponse<String> httpResponse = httpClient.send(httpRequest, HttpResponse.BodyHandlers.ofString());
        if (httpResponse.statusCode() >= 200 && httpResponse.statusCode() < 300) {
            JsonNode json = objectMapper.readTree(httpResponse.body());
            return json.path("messages").path(0).path("id").asText("");
        }

        throw new IllegalArgumentException(extraerErrorMeta(httpResponse.body(), httpResponse.statusCode()));
    }

    private String subirPdfAMeta(byte[] pdfBytes, String fileName) throws Exception {
        String boundary = "----HolaCafeBoundary" + UUID.randomUUID().toString().replace("-", "");
        ByteArrayOutputStream body = new ByteArrayOutputStream();

        body.write(("--" + boundary + "\r\n").getBytes(StandardCharsets.UTF_8));
        body.write("Content-Disposition: form-data; name=\"messaging_product\"\r\n\r\n".getBytes(StandardCharsets.UTF_8));
        body.write("whatsapp\r\n".getBytes(StandardCharsets.UTF_8));

        body.write(("--" + boundary + "\r\n").getBytes(StandardCharsets.UTF_8));
        body.write("Content-Disposition: form-data; name=\"type\"\r\n\r\n".getBytes(StandardCharsets.UTF_8));
        body.write("application/pdf\r\n".getBytes(StandardCharsets.UTF_8));

        body.write(("--" + boundary + "\r\n").getBytes(StandardCharsets.UTF_8));
        body.write(("Content-Disposition: form-data; name=\"file\"; filename=\"" + fileName + "\"\r\n").getBytes(StandardCharsets.UTF_8));
        body.write("Content-Type: application/pdf\r\n\r\n".getBytes(StandardCharsets.UTF_8));
        body.write(pdfBytes);
        body.write(("\r\n--" + boundary + "--\r\n").getBytes(StandardCharsets.UTF_8));

        String uploadUrl = String.format(
                "https://graph.facebook.com/%s/%s/media",
                apiVersion.trim(),
                phoneNumberId.trim()
        );

        HttpRequest uploadRequest = HttpRequest.newBuilder()
                .uri(URI.create(uploadUrl))
                .timeout(Duration.ofSeconds(25))
                .header("Authorization", "Bearer " + accessToken.trim())
                .header("Content-Type", "multipart/form-data; boundary=" + boundary)
                .POST(HttpRequest.BodyPublishers.ofByteArray(body.toByteArray()))
                .build();

        HttpResponse<String> uploadResponse = httpClient.send(uploadRequest, HttpResponse.BodyHandlers.ofString());
        if (uploadResponse.statusCode() >= 200 && uploadResponse.statusCode() < 300) {
            JsonNode json = objectMapper.readTree(uploadResponse.body());
            String mediaId = json.path("id").asText("");
            if (!mediaId.isBlank()) {
                return mediaId;
            }
        }

        throw new IllegalArgumentException(extraerErrorMeta(uploadResponse.body(), uploadResponse.statusCode()));
    }

    private String safeVar(String value, String fallback) {
        if (value == null || value.isBlank()) return fallback;
        return value.replaceAll("[\\r\\n\\t]+", " ").replaceAll("\\s{2,}", " ").trim();
    }

    private String extraerErrorMeta(String body, int statusCode) {
        try {
            JsonNode root = objectMapper.readTree(body);
            JsonNode err = root.path("error");
            int code = err.path("code").asInt(0);
            String msg = err.path("message").asText("");

            if (code == 131030) {
                return "Ese número no está en la lista de destinatarios de prueba de Meta. Agrégalo en Meta for Developers → WhatsApp → API Setup → To.";
            }
            if (code == 190) {
                return "El token temporal de Meta expiró o es inválido. Genera uno nuevo en Meta for Developers y actualiza meta.whatsapp.token.";
            }
            if (!msg.isBlank()) {
                return "Meta WhatsApp (" + statusCode + "): " + msg;
            }
        } catch (Exception ex) {
            log.debug("No se pudo parsear respuesta de error de Meta: {}", ex.getMessage());
        }
        return "Error de Meta WhatsApp Cloud API (HTTP " + statusCode + ").";
    }
}
