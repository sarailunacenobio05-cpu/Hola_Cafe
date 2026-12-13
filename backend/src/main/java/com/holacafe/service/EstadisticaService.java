package com.holacafe.service;

import com.holacafe.dto.EstadisticasResponse;
import com.holacafe.dto.EstadisticasResponse.CategoriaEstadistica;
import com.holacafe.dto.EstadisticasResponse.MeseroEstadistica;
import com.holacafe.dto.EstadisticasResponse.MetodoPagoEstadistica;
import com.holacafe.dto.EstadisticasResponse.ProductoEstadistica;
import com.holacafe.dto.EstadisticasResponse.TendenciaPunto;
import com.holacafe.model.DetalleOrden;
import com.holacafe.model.OrdenComanda;
import com.holacafe.repositories.OrdenComandaRepository;
import com.holacafe.util.DateRangeHelper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Month;
import java.time.format.TextStyle;
import java.time.temporal.TemporalAdjusters;
import java.util.*;

@Service
@RequiredArgsConstructor
public class EstadisticaService {

    private static final Locale LOCALE_ES = Locale.forLanguageTag("es-MX");

    private final OrdenComandaRepository ordenComandaRepository;

    @Transactional(readOnly = true)
    public EstadisticasResponse obtenerEstadisticas(String periodoRaw, LocalDate fechaRef) {
        String periodo = normalizarPeriodo(periodoRaw);
        LocalDate fecha = (fechaRef != null) ? fechaRef : DateRangeHelper.ahoraMexico().toLocalDate();

        LocalDate inicioFecha;
        LocalDate finFecha;

        switch (periodo) {
            case "semana" -> {
                inicioFecha = fecha.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
                finFecha = inicioFecha.plusDays(6);
            }
            case "mes" -> {
                inicioFecha = fecha.withDayOfMonth(1);
                finFecha = fecha.with(TemporalAdjusters.lastDayOfMonth());
            }
            case "anio" -> {
                inicioFecha = LocalDate.of(fecha.getYear(), 1, 1);
                finFecha = LocalDate.of(fecha.getYear(), 12, 31);
            }
            default -> {
                inicioFecha = fecha;
                finFecha = fecha;
            }
        }

        LocalDateTime inicio = DateRangeHelper.inicioDelDia(inicioFecha);
        LocalDateTime fin = DateRangeHelper.finDelDia(finFecha);

        List<OrdenComanda> ordenes = ordenComandaRepository.findByFechaBetweenOrderByFechaDesc(inicio, fin);

        BigDecimal ingresosTotales = BigDecimal.ZERO;
        BigDecimal propinasTotales = BigDecimal.ZERO;
        BigDecimal descuentosTotales = BigDecimal.ZERO;
        int totalTickets = 0;
        int ticketsCancelados = 0;
        int unidadesVendidas = 0;
        List<Integer> foliosIncluidos = new ArrayList<>();

        Map<String, ProductoAcc> productosMap = new LinkedHashMap<>();
        Map<String, CategoriaAcc> categoriasMap = new LinkedHashMap<>();
        Map<String, MetodoAcc> metodosMap = new LinkedHashMap<>();
        Map<String, MeseroAcc> meserosMap = new LinkedHashMap<>();
        Map<String, TendenciaAcc> tendenciaMap = inicializarTendencia(periodo, inicioFecha, finFecha);

        for (OrdenComanda orden : ordenes) {
            String estado = orden.getEstado() != null ? orden.getEstado().trim().toLowerCase() : "";
            if (estado.contains("cancel")) {
                ticketsCancelados++;
                continue;
            }
            // Incluir órdenes pagadas/cerradas (o todas las no canceladas con total > 0)
            BigDecimal total = safe(orden.getTotal());
            if (estado.equals("abierta") && total.compareTo(BigDecimal.ZERO) <= 0) {
                continue;
            }

            totalTickets++;
            if (orden.getFolio() != null) {
                foliosIncluidos.add(orden.getFolio());
            }

            BigDecimal subtotal = safe(orden.getSubtotal());
            BigDecimal propina = safe(orden.getPropina());
            BigDecimal descPct = safe(orden.getDescuentoPorcentaje());
            BigDecimal descuentoMonto = subtotal.multiply(descPct)
                    .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);

            ingresosTotales = ingresosTotales.add(total);
            propinasTotales = propinasTotales.add(propina);
            descuentosTotales = descuentosTotales.add(descuentoMonto);

            // Método de pago
            String metodo = normalizarMetodoPago(orden.getMetodoPago());
            metodosMap.computeIfAbsent(metodo, k -> new MetodoAcc(metodo)).agregar(total);

            // Mesero
            String meseroNombre = (orden.getMesero() != null && orden.getMesero().getNombre() != null)
                    ? orden.getMesero().getNombre()
                    : "Sin asignar";
            meserosMap.computeIfAbsent(meseroNombre, k -> new MeseroAcc(meseroNombre)).agregar(total);

            // Tendencia temporal
            if (orden.getFecha() != null) {
                String bucket = resolverBucket(periodo, orden.getFecha());
                tendenciaMap.computeIfAbsent(bucket, k -> new TendenciaAcc(bucket)).agregar(total);
            }

            // Detalles de productos
            if (orden.getDetalles() != null) {
                for (DetalleOrden det : orden.getDetalles()) {
                    int qty = det.getCantidad() != null ? det.getCantidad() : 0;
                    if (qty <= 0) continue;

                    BigDecimal detSub = safe(det.getSubtotal());
                    if (detSub.compareTo(BigDecimal.ZERO) == 0 && det.getPrecioUnitario() != null) {
                        detSub = det.getPrecioUnitario().multiply(BigDecimal.valueOf(qty));
                    }

                    String prodId = det.getProducto() != null ? det.getProducto().getId() : "prod-desconocido";
                    String prodNombre = (det.getProducto() != null && det.getProducto().getNombre() != null)
                            ? det.getProducto().getNombre()
                            : "Producto";
                    String catNombre = (det.getProducto() != null
                            && det.getProducto().getCategoria() != null
                            && det.getProducto().getCategoria().getNombre() != null)
                            ? det.getProducto().getCategoria().getNombre()
                            : "General";

                    unidadesVendidas += qty;
                    productosMap
                            .computeIfAbsent(prodId, k -> new ProductoAcc(prodId, prodNombre, catNombre))
                            .agregar(qty, detSub);
                    categoriasMap
                            .computeIfAbsent(catNombre, k -> new CategoriaAcc(catNombre))
                            .agregar(qty, detSub);
                }
            }
        }

        BigDecimal ticketPromedio = totalTickets > 0
                ? ingresosTotales.divide(BigDecimal.valueOf(totalTickets), 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        List<ProductoEstadistica> productosOrdenadosDesc = productosMap.values().stream()
                .sorted(Comparator.comparingInt(ProductoAcc::unidades).reversed()
                        .thenComparing(ProductoAcc::ingresos, Comparator.reverseOrder()))
                .map(ProductoAcc::toDto)
                .toList();

        List<ProductoEstadistica> productosOrdenadosAsc = productosMap.values().stream()
                .sorted(Comparator.comparingInt(ProductoAcc::unidades)
                        .thenComparing(ProductoAcc::ingresos))
                .map(ProductoAcc::toDto)
                .toList();

        ProductoEstadistica masVendido = productosOrdenadosDesc.isEmpty() ? null : productosOrdenadosDesc.get(0);
        ProductoEstadistica menosVendido = productosOrdenadosAsc.isEmpty() ? null : productosOrdenadosAsc.get(0);

        List<CategoriaEstadistica> categorias = categoriasMap.values().stream()
                .sorted(Comparator.comparing(CategoriaAcc::ingresos, Comparator.reverseOrder()))
                .map(CategoriaAcc::toDto)
                .toList();

        List<MetodoPagoEstadistica> metodos = metodosMap.values().stream()
                .sorted(Comparator.comparing(MetodoAcc::monto, Comparator.reverseOrder()))
                .map(MetodoAcc::toDto)
                .toList();

        List<MeseroEstadistica> meseros = meserosMap.values().stream()
                .sorted(Comparator.comparing(MeseroAcc::ingresos, Comparator.reverseOrder()))
                .map(MeseroAcc::toDto)
                .toList();

        List<TendenciaPunto> tendencia = tendenciaMap.values().stream()
                .map(TendenciaAcc::toDto)
                .toList();

        return EstadisticasResponse.builder()
                .periodo(periodo)
                .fechaInicio(inicioFecha.toString())
                .fechaFin(finFecha.toString())
                .ingresosTotales(ingresosTotales.setScale(2, RoundingMode.HALF_UP))
                .propinasTotales(propinasTotales.setScale(2, RoundingMode.HALF_UP))
                .descuentosTotales(descuentosTotales.setScale(2, RoundingMode.HALF_UP))
                .totalTickets(totalTickets)
                .ticketsCancelados(ticketsCancelados)
                .ticketPromedio(ticketPromedio)
                .unidadesVendidas(unidadesVendidas)
                .foliosIncluidos(foliosIncluidos)
                .productoMasVendido(masVendido)
                .productoMenosVendido(menosVendido)
                .topProductos(productosOrdenadosDesc.stream().limit(6).toList())
                .productosMenosVendidos(productosOrdenadosAsc.stream().limit(5).toList())
                .ventasPorCategoria(categorias)
                .ventasPorMetodoPago(metodos)
                .rendimientoMeseros(meseros)
                .tendenciaTemporal(tendencia)
                .build();
    }

    private String normalizarPeriodo(String raw) {
        if (raw == null) return "dia";
        return switch (raw.trim().toLowerCase()) {
            case "semana", "week" -> "semana";
            case "mes", "month" -> "mes";
            case "anio", "año", "year" -> "anio";
            default -> "dia";
        };
    }

    private String normalizarMetodoPago(String raw) {
        if (raw == null || raw.isBlank()) return "Efectivo";
        String lower = raw.toLowerCase();
        if (lower.contains("tarj") || lower.contains("terminal")) return "Tarjeta";
        if (lower.contains("trans") || lower.contains("qr") || lower.contains("codi")) return "Transferencia";
        return "Efectivo";
    }

    private BigDecimal safe(BigDecimal val) {
        return val != null ? val : BigDecimal.ZERO;
    }

    private Map<String, TendenciaAcc> inicializarTendencia(String periodo, LocalDate inicio, LocalDate fin) {
        Map<String, TendenciaAcc> map = new LinkedHashMap<>();
        switch (periodo) {
            case "dia" -> {
                for (int h = 8; h <= 22; h += 2) {
                    String label = String.format("%02d:00", h);
                    map.put(label, new TendenciaAcc(label));
                }
            }
            case "semana" -> {
                LocalDate d = inicio;
                while (!d.isAfter(fin)) {
                    String label = capitalizar(d.getDayOfWeek().getDisplayName(TextStyle.SHORT, LOCALE_ES));
                    map.put(label, new TendenciaAcc(label));
                    d = d.plusDays(1);
                }
            }
            case "mes" -> {
                for (int w = 1; w <= 5; w++) {
                    String label = "Sem " + w;
                    map.put(label, new TendenciaAcc(label));
                }
            }
            case "anio" -> {
                for (Month m : Month.values()) {
                    String label = capitalizar(m.getDisplayName(TextStyle.SHORT, LOCALE_ES));
                    map.put(label, new TendenciaAcc(label));
                }
            }
        }
        return map;
    }

    private String resolverBucket(String periodo, LocalDateTime fecha) {
        return switch (periodo) {
            case "dia" -> {
                int h = fecha.getHour();
                int bucketHour = Math.max(8, Math.min(22, (h / 2) * 2));
                yield String.format("%02d:00", bucketHour);
            }
            case "semana" -> capitalizar(fecha.getDayOfWeek().getDisplayName(TextStyle.SHORT, LOCALE_ES));
            case "mes" -> "Sem " + Math.min(5, ((fecha.getDayOfMonth() - 1) / 7) + 1);
            case "anio" -> capitalizar(fecha.getMonth().getDisplayName(TextStyle.SHORT, LOCALE_ES));
            default -> "08:00";
        };
    }

    private String capitalizar(String s) {
        if (s == null || s.isEmpty()) return "";
        String clean = s.replace(".", "");
        return clean.substring(0, 1).toUpperCase() + clean.substring(1);
    }

    private static final class ProductoAcc {
        final String id;
        final String nombre;
        final String categoria;
        int unidades = 0;
        BigDecimal ingresos = BigDecimal.ZERO;

        ProductoAcc(String id, String nombre, String categoria) {
            this.id = id;
            this.nombre = nombre;
            this.categoria = categoria;
        }

        void agregar(int qty, BigDecimal monto) {
            this.unidades += qty;
            this.ingresos = this.ingresos.add(monto);
        }

        int unidades() { return unidades; }
        BigDecimal ingresos() { return ingresos; }

        ProductoEstadistica toDto() {
            return ProductoEstadistica.builder()
                    .productoId(id)
                    .nombre(nombre)
                    .categoria(categoria)
                    .unidades(unidades)
                    .ingresos(ingresos.setScale(2, RoundingMode.HALF_UP))
                    .build();
        }
    }

    private static final class CategoriaAcc {
        final String categoria;
        int unidades = 0;
        BigDecimal ingresos = BigDecimal.ZERO;

        CategoriaAcc(String categoria) { this.categoria = categoria; }

        void agregar(int qty, BigDecimal monto) {
            this.unidades += qty;
            this.ingresos = this.ingresos.add(monto);
        }

        BigDecimal ingresos() { return ingresos; }

        CategoriaEstadistica toDto() {
            return CategoriaEstadistica.builder()
                    .categoria(categoria)
                    .unidades(unidades)
                    .ingresos(ingresos.setScale(2, RoundingMode.HALF_UP))
                    .build();
        }
    }

    private static final class MetodoAcc {
        final String metodo;
        int tickets = 0;
        BigDecimal monto = BigDecimal.ZERO;

        MetodoAcc(String metodo) { this.metodo = metodo; }

        void agregar(BigDecimal total) {
            this.tickets++;
            this.monto = this.monto.add(total);
        }

        BigDecimal monto() { return monto; }

        MetodoPagoEstadistica toDto() {
            return MetodoPagoEstadistica.builder()
                    .metodo(metodo)
                    .tickets(tickets)
                    .monto(monto.setScale(2, RoundingMode.HALF_UP))
                    .build();
        }
    }

    private static final class MeseroAcc {
        final String nombre;
        int tickets = 0;
        BigDecimal ingresos = BigDecimal.ZERO;

        MeseroAcc(String nombre) { this.nombre = nombre; }

        void agregar(BigDecimal total) {
            this.tickets++;
            this.ingresos = this.ingresos.add(total);
        }

        BigDecimal ingresos() { return ingresos; }

        MeseroEstadistica toDto() {
            return MeseroEstadistica.builder()
                    .nombre(nombre)
                    .tickets(tickets)
                    .ingresos(ingresos.setScale(2, RoundingMode.HALF_UP))
                    .build();
        }
    }

    private static final class TendenciaAcc {
        final String etiqueta;
        int tickets = 0;
        BigDecimal ingresos = BigDecimal.ZERO;

        TendenciaAcc(String etiqueta) { this.etiqueta = etiqueta; }

        void agregar(BigDecimal total) {
            this.tickets++;
            this.ingresos = this.ingresos.add(total);
        }

        TendenciaPunto toDto() {
            return TendenciaPunto.builder()
                    .etiqueta(etiqueta)
                    .tickets(tickets)
                    .ingresos(ingresos.setScale(2, RoundingMode.HALF_UP))
                    .build();
        }
    }
}
