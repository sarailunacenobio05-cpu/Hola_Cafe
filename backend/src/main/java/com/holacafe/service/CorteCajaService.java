package com.holacafe.service;

import com.holacafe.dto.CorteCajaResponse;
import com.holacafe.dto.PagedResponse;
import com.holacafe.dto.RegistrarCorteRequest;
import com.holacafe.exception.ResourceNotFoundException;
import com.holacafe.mapper.CorteCajaMapper;
import com.holacafe.model.CorteCaja;
import com.holacafe.model.OrdenComanda;
import com.holacafe.model.Usuario;
import com.holacafe.repositories.CorteCajaRepository;
import com.holacafe.repositories.OrdenComandaRepository;
import com.holacafe.repositories.UsuarioRepository;
import com.holacafe.util.DateRangeHelper;
import com.holacafe.util.PaginationHelper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class CorteCajaService {

    private final CorteCajaRepository corteCajaRepository;
    private final OrdenComandaRepository ordenComandaRepository;
    private final UsuarioRepository usuarioRepository;
    private final CorteCajaMapper corteCajaMapper;

    @Transactional(readOnly = true)
    public List<CorteCajaResponse> listar(LocalDate fecha) {
        List<CorteCaja> cortes = (fecha != null)
                ? corteCajaRepository.findByFechaBetweenOrderByFechaDesc(
                        DateRangeHelper.inicioDelDia(fecha),
                        DateRangeHelper.finDelDia(fecha))
                : corteCajaRepository.findAllByOrderByFechaDesc();

        return cortes.stream()
                .map(corteCajaMapper::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public PagedResponse<CorteCajaResponse> listarPaginado(int page, int size, LocalDate fecha) {
        return PaginationHelper.paginar(listar(fecha), page, size);
    }

    @Transactional
    public CorteCajaResponse registrarCorte(RegistrarCorteRequest request, String correoResponsable) {
        Usuario responsable = usuarioRepository.findByCorreo(correoResponsable)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Usuario responsable no encontrado con correo: " + correoResponsable));

        LocalDateTime ahora = DateRangeHelper.ahoraMexico();
        LocalDateTime inicioDia = DateRangeHelper.inicioDelDia(ahora.toLocalDate());
        List<OrdenComanda> comandasSinCorte =
                ordenComandaRepository.findByFechaBetweenOrderByFechaDesc(inicioDia, ahora)
                        .stream()
                        .filter(c -> "PAGADA".equalsIgnoreCase(c.getEstado()) && c.getCorteCaja() == null)
                        .toList();

        int totalTickets = (request.getTotalTickets() != null && request.getTotalTickets() > 0)
                ? request.getTotalTickets()
                : comandasSinCorte.size();

        BigDecimal totalVentas = request.getMontoEfectivo()
                .add(request.getMontoTarjeta())
                .add(request.getMontoTransferenciaQr());

        String folio = "CORTE-" + ahora.format(DateRangeHelper.FORMATO_FOLIO_CORTE);

        CorteCaja corte = new CorteCaja();
        corte.setFolio(folio);
        corte.setResponsable(responsable);
        corte.setTotalVentas(totalVentas);
        corte.setMontoEfectivo(request.getMontoEfectivo());
        corte.setMontoTarjeta(request.getMontoTarjeta());
        corte.setMontoTransferenciaQr(request.getMontoTransferenciaQr());
        corte.setTotalTickets(totalTickets);
        corte.setObservaciones(request.getObservaciones());
        corte.setFecha(ahora);

        CorteCaja corteGuardado = corteCajaRepository.save(corte);

        if (!comandasSinCorte.isEmpty()) {
            for (OrdenComanda orden : comandasSinCorte) {
                orden.setCorteCaja(corteGuardado);
            }
            ordenComandaRepository.saveAll(comandasSinCorte);
        }

        return corteCajaMapper.toResponse(corteGuardado);
    }
}
