package com.holacafe.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

@Component
@RequiredArgsConstructor
public class GoogleTokenVerifier {

    private final ObjectMapper objectMapper;

    @Value("${google.oauth.client-id:}")
    private String googleClientId;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    public record GoogleUserClaims(String correo, String nombre, String foto) {
    }

    public GoogleUserClaims verify(String idToken) {
        if (idToken == null || idToken.isBlank()) {
            throw new BadCredentialsException("Token de Google inválido");
        }

        JsonNode payload = fetchTokenInfo(idToken.trim());
        String aud = payload.path("aud").asText("");
        if (googleClientId != null && !googleClientId.isBlank() && !googleClientId.trim().equals(aud)) {
            throw new BadCredentialsException("El token de Google no corresponde a esta aplicación");
        }

        String emailVerified = payload.path("email_verified").asText("false");
        String correo = payload.path("email").asText("").trim().toLowerCase();
        if (correo.isBlank() || !"true".equalsIgnoreCase(emailVerified)) {
            throw new BadCredentialsException("Tu cuenta de Google no tiene un correo verificado");
        }

        String nombre = payload.path("name").asText("").trim();
        String foto = payload.path("picture").asText("").trim();
        return new GoogleUserClaims(correo, nombre, foto);
    }

    private JsonNode fetchTokenInfo(String idToken) {
        try {
            String url = "https://oauth2.googleapis.com/tokeninfo?id_token="
                    + URLEncoder.encode(idToken, StandardCharsets.UTF_8);
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(10))
                    .GET()
                    .build();
            HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() != 200) {
                throw new BadCredentialsException("No se pudo verificar tu sesión con Google");
            }
            return objectMapper.readTree(resp.body());
        } catch (BadCredentialsException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new BadCredentialsException("Error al validar la cuenta de Google: " + ex.getMessage());
        }
    }
}
