package com.holacafe.util;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

public final class DateRangeHelper {

    public static final ZoneId ZONA_MEXICO = ZoneId.of("America/Mexico_City");
    public static final DateTimeFormatter FORMATO_FECHA_CORTA = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    public static final DateTimeFormatter FORMATO_FOLIO_CORTE = DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss");

    private DateRangeHelper() {
    }

    public static LocalDateTime ahoraMexico() {
        return LocalDateTime.now(ZONA_MEXICO);
    }

    public static LocalDateTime inicioDelDia(LocalDate fecha) {
        return fecha.atStartOfDay();
    }

    public static LocalDateTime finDelDia(LocalDate fecha) {
        return fecha.atTime(LocalTime.MAX);
    }
}
