package com.holacafe.service;

import com.holacafe.model.EstadoOperativo;
import com.holacafe.repositories.EstadoOperativoRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Slf4j
@Service
@RequiredArgsConstructor
public class SyncService {

    private static final Set<String> CLAVES_MESERO = Set.of(
            "tables", "cocinaTickets", "barAlerts", "mesasAtendidas",
            "ticketsRegistrados", "bitacoraEventos", "ultimoFolio"
    );

    private static final Set<String> CLAVES_COCINERO = Set.of(
            "tables", "cocinaTickets", "barAlerts", "mesasAtendidas", "bitacoraEventos"
    );

    private final EstadoOperativoRepository estadoOperativoRepository;

    @Transactional(readOnly = true)
    public Map<String, Object> obtenerCambios(long sinceVersion) {
        return obtenerCambios(sinceVersion, null);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> obtenerCambios(long sinceVersion, Set<String> keysFiltro) {
        Long maxVersion = estadoOperativoRepository.obtenerVersionMaxima();
        long max = (maxVersion != null) ? maxVersion : 0L;

        boolean filtrarClaves = keysFiltro != null && !keysFiltro.isEmpty();
        Map<String, String> cambios = new HashMap<>();
        if (max > sinceVersion) {
            List<EstadoOperativo> filas = (sinceVersion <= 0)
                    ? estadoOperativoRepository.findAll()
                    : estadoOperativoRepository.findByVersionGreaterThan(sinceVersion);
            for (EstadoOperativo fila : filas) {
                if (!filtrarClaves || keysFiltro.contains(fila.getClave())) {
                    cambios.put(fila.getClave(), fila.getValor());
                }
            }
        }

        Map<String, Object> respuesta = new HashMap<>();
        respuesta.put("maxVersion", max);
        respuesta.put("cambios", cambios);
        return respuesta;
    }

    @Transactional
    public synchronized Map<String, Object> guardarCambios(Map<String, ?> cambiosRaw) {
        return guardarCambios(cambiosRaw, Set.of("ROLE_ADMINISTRADOR"));
    }

    @Transactional
    public synchronized Map<String, Object> guardarCambios(Map<String, ?> cambiosRaw, Set<String> roles) {
        boolean esAdmin = roles != null && roles.contains("ROLE_ADMINISTRADOR");
        boolean esMesero = roles != null && roles.contains("ROLE_MESERO");
        boolean esCocinero = roles != null && roles.contains("ROLE_COCINERO");

        Long maxVersion = estadoOperativoRepository.obtenerVersionMaxima();
        long nuevaVersion = ((maxVersion != null) ? maxVersion : 0L) + 1L;
        boolean huboGuardados = false;

        if (cambiosRaw != null && !cambiosRaw.isEmpty()) {
            LocalDateTime ahora = LocalDateTime.now();
            for (Map.Entry<String, ?> entry : cambiosRaw.entrySet()) {
                if (entry.getKey() == null || entry.getValue() == null) continue;
                String claveLimpia = entry.getKey().trim();
                if (claveLimpia.isBlank() || claveLimpia.length() > 64) continue;

                if (!puedeEscribirClave(claveLimpia, esAdmin, esMesero, esCocinero)) {
                    log.warn("Bloqueado intento de escritura en clave sync '{}' por roles {}", claveLimpia, roles);
                    continue;
                }

                EstadoOperativo entidad = estadoOperativoRepository.findById(claveLimpia)
                        .orElseGet(() -> {
                            EstadoOperativo e = new EstadoOperativo();
                            e.setClave(claveLimpia);
                            return e;
                        });
                entidad.setValor(String.valueOf(entry.getValue()));
                entidad.setVersion(nuevaVersion);
                entidad.setActualizadoEn(ahora);
                estadoOperativoRepository.save(entidad);
                huboGuardados = true;
            }
        }

        if (!huboGuardados) {
            nuevaVersion = (maxVersion != null) ? maxVersion : 0L;
        }

        Map<String, Object> respuesta = new HashMap<>();
        respuesta.put("maxVersion", nuevaVersion);
        return respuesta;
    }

    private boolean puedeEscribirClave(String clave, boolean esAdmin, boolean esMesero, boolean esCocinero) {
        if (esAdmin) return true;
        if (esMesero) return CLAVES_MESERO.contains(clave);
        if (esCocinero) return CLAVES_COCINERO.contains(clave);
        return false;
    }
}
