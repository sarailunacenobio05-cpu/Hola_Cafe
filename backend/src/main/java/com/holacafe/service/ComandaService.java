package com.holacafe.service;

import com.holacafe.dto.RegistrarCobroRequest;
import com.holacafe.dto.TicketRevisionResponse;
import com.holacafe.exception.ResourceNotFoundException;
import com.holacafe.mapper.ComandaMapper;
import com.holacafe.model.DetalleOrden;
import com.holacafe.model.Mesa;
import com.holacafe.model.OrdenComanda;
import com.holacafe.model.ProductoMenu;
import com.holacafe.model.Usuario;
import com.holacafe.repositories.DetalleOrdenRepository;
import com.holacafe.repositories.MesaRepository;
import com.holacafe.repositories.OrdenComandaRepository;
import com.holacafe.repositories.ProductoMenuRepository;
import com.holacafe.repositories.UsuarioRepository;
import com.holacafe.util.DateRangeHelper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ComandaService {

    private final OrdenComandaRepository ordenComandaRepository;
    private final DetalleOrdenRepository detalleOrdenRepository;
    private final MesaRepository mesaRepository;
    private final UsuarioRepository usuarioRepository;
    private final ProductoMenuRepository productoMenuRepository;
    private final ComandaMapper comandaMapper;

    @Transactional
    public TicketRevisionResponse registrarCobro(RegistrarCobroRequest request, String correoUsuario) {
        LocalDateTime ahora = DateRangeHelper.ahoraMexico();

        // Evitar duplicados si el mismo folio ya fue registrado hoy
        List<OrdenComanda> delDia = ordenComandaRepository.findByFechaBetweenOrderByFechaDesc(
                DateRangeHelper.inicioDelDia(ahora.toLocalDate()),
                DateRangeHelper.finDelDia(ahora.toLocalDate()));
        for (OrdenComanda existente : delDia) {
            if (request.getFolio().equals(existente.getFolio())) {
                return comandaMapper.toTicketRevisionResponse(existente);
            }
        }

        Mesa mesa = mesaRepository.findById(request.getMesaId())
                .orElseThrow(() -> new ResourceNotFoundException("Mesa no encontrada: " + request.getMesaId()));

        Usuario mesero = (correoUsuario != null)
                ? usuarioRepository.findByCorreo(correoUsuario).orElse(null)
                : null;
        if (mesero == null) {
            mesero = usuarioRepository.findAll().stream().findFirst()
                    .orElseThrow(() -> new ResourceNotFoundException("No hay usuarios registrados en el sistema"));
        }

        BigDecimal subtotal = safeMoney(request.getSubtotal());
        BigDecimal descuentoPct = safeMoney(request.getDescuentoPorcentaje());
        BigDecimal propina = safeMoney(request.getPropina());
        BigDecimal total = safeMoney(request.getTotal());

        OrdenComanda orden = new OrdenComanda();
        orden.setId("ord-" + UUID.randomUUID().toString().substring(0, 8));
        orden.setFolio(request.getFolio());
        orden.setMesa(mesa);
        orden.setMesero(mesero);
        orden.setEstado("PAGADA");
        orden.setSubtotal(subtotal);
        orden.setDescuentoPorcentaje(descuentoPct);
        orden.setPropina(propina);
        orden.setTotal(total);
        orden.setMetodoPago(request.getMetodoPago() != null ? request.getMetodoPago() : "Efectivo");
        orden.setMontoPagado(total);
        orden.setCambio(BigDecimal.ZERO);
        orden.setRevisado(false);
        orden.setFecha(ahora);

        List<DetalleOrden> detalles = new ArrayList<>();
        if (request.getItems() != null) {
            for (RegistrarCobroRequest.ItemCobro item : request.getItems()) {
                if (item.getProductoId() == null || item.getCantidad() == null || item.getCantidad() <= 0) {
                    continue;
                }
                ProductoMenu producto = productoMenuRepository.findById(item.getProductoId()).orElse(null);
                if (producto == null) continue;

                BigDecimal precioUnit = item.getPrecioUnitario() != null
                        ? safeMoney(item.getPrecioUnitario())
                        : safeMoney(producto.getPrecio());
                BigDecimal detSubtotal = precioUnit.multiply(BigDecimal.valueOf(item.getCantidad()))
                        .setScale(2, RoundingMode.HALF_UP);

                DetalleOrden det = new DetalleOrden();
                det.setOrden(orden);
                det.setProducto(producto);
                det.setCantidad(item.getCantidad());
                det.setPrecioUnitario(precioUnit);
                det.setSubtotal(detSubtotal);
                det.setNotas(item.getNotas());
                det.setCompletado(true);
                det.setFechaCompletado(ahora);
                detalles.add(det);
            }
        }
        orden.setDetalles(detalles);

        OrdenComanda guardada = ordenComandaRepository.save(orden);
        return comandaMapper.toTicketRevisionResponse(guardada);
    }

    private BigDecimal safeMoney(BigDecimal val) {
        return val != null ? val.setScale(2, RoundingMode.HALF_UP) : BigDecimal.ZERO;
    }

    @Transactional(readOnly = true)
    public List<TicketRevisionResponse> listarTicketsPorFecha(LocalDate fecha) {
        LocalDate fechaConsulta = (fecha != null) ? fecha : LocalDate.now();
        return ordenComandaRepository.findByFechaBetweenOrderByFechaDesc(
                        DateRangeHelper.inicioDelDia(fechaConsulta),
                        DateRangeHelper.finDelDia(fechaConsulta))
                .stream()
                .map(comandaMapper::toTicketRevisionResponse)
                .toList();
    }

    @Transactional
    public TicketRevisionResponse alternarRevisado(String id) {
        OrdenComanda orden = ordenComandaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Comanda no encontrada con ID: " + id));

        orden.setRevisado(!Boolean.TRUE.equals(orden.getRevisado()));
        return comandaMapper.toTicketRevisionResponse(ordenComandaRepository.save(orden));
    }

    @Transactional
    public void marcarPlatilloCompletado(Integer detalleId, boolean completado) {
        DetalleOrden detalle = detalleOrdenRepository.findById(detalleId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Detalle de orden no encontrado con ID: " + detalleId));

        detalle.setCompletado(completado);
        detalle.setFechaCompletado(completado ? LocalDateTime.now() : null);
        detalleOrdenRepository.save(detalle);
    }
}
