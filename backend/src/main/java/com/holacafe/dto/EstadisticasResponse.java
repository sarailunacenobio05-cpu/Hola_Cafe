package com.holacafe.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EstadisticasResponse {
    private String periodo;
    private String fechaInicio;
    private String fechaFin;
    private BigDecimal ingresosTotales;
    private BigDecimal propinasTotales;
    private BigDecimal descuentosTotales;
    private int totalTickets;
    private int ticketsCancelados;
    private BigDecimal ticketPromedio;
    private int unidadesVendidas;
    private List<Integer> foliosIncluidos;
    private ProductoEstadistica productoMasVendido;
    private ProductoEstadistica productoMenosVendido;
    private List<ProductoEstadistica> topProductos;
    private List<ProductoEstadistica> productosMenosVendidos;
    private List<CategoriaEstadistica> ventasPorCategoria;
    private List<MetodoPagoEstadistica> ventasPorMetodoPago;
    private List<MeseroEstadistica> rendimientoMeseros;
    private List<TendenciaPunto> tendenciaTemporal;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ProductoEstadistica {
        private String productoId;
        private String nombre;
        private String categoria;
        private int unidades;
        private BigDecimal ingresos;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CategoriaEstadistica {
        private String categoria;
        private int unidades;
        private BigDecimal ingresos;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MetodoPagoEstadistica {
        private String metodo;
        private int tickets;
        private BigDecimal monto;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MeseroEstadistica {
        private String nombre;
        private int tickets;
        private BigDecimal ingresos;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TendenciaPunto {
        private String etiqueta;
        private int tickets;
        private BigDecimal ingresos;
    }
}
