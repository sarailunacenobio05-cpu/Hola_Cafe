package com.holacafe.service;

import com.holacafe.dto.ActualizarUsuarioRequest;
import com.holacafe.dto.PagedResponse;
import com.holacafe.dto.UsuarioResponse;
import com.holacafe.exception.ResourceNotFoundException;
import com.holacafe.mapper.UsuarioMapper;
import com.holacafe.model.CorteCaja;
import com.holacafe.model.Mesa;
import com.holacafe.model.OrdenComanda;
import com.holacafe.model.Rol;
import com.holacafe.model.Usuario;
import com.holacafe.repositories.CorteCajaRepository;
import com.holacafe.repositories.MesaRepository;
import com.holacafe.repositories.OrdenComandaRepository;
import com.holacafe.repositories.RolRepository;
import com.holacafe.repositories.UsuarioRepository;
import com.holacafe.util.PaginationHelper;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final RolRepository rolRepository;
    private final MesaRepository mesaRepository;
    private final OrdenComandaRepository ordenComandaRepository;
    private final CorteCajaRepository corteCajaRepository;
    private final PasswordEncoder passwordEncoder;
    private final UsuarioMapper usuarioMapper;

    @Transactional(readOnly = true)
    public List<UsuarioResponse> listarFiltrados(String search, String estado) {
        return usuarioRepository.findAll().stream()
                .filter(u -> coincideBusqueda(u, search))
                .filter(u -> coincideEstado(u, estado))
                .map(usuarioMapper::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public PagedResponse<UsuarioResponse> listarPaginado(int page, int size, String search, String estado) {
        return PaginationHelper.paginar(listarFiltrados(search, estado), page, size);
    }

    @Transactional
    public void eliminarUsuario(String id, String correoAdminActual) {
        Usuario usuario = buscarUsuarioPorId(id);

        if (correoAdminActual != null && usuario.getCorreo().equalsIgnoreCase(correoAdminActual)) {
            throw new IllegalArgumentException(
                    "No puedes eliminar tu propia cuenta mientras tienes la sesión activa.");
        }

        desasignarMesas(id);
        reasignarHistorialSiExiste(id, correoAdminActual);
        usuarioRepository.delete(usuario);
    }

    @Transactional
    public UsuarioResponse actualizarUsuario(
            String id,
            ActualizarUsuarioRequest request,
            String correoAdminActual) {
        Usuario usuario = buscarUsuarioPorId(id);

        String correoLimpio = request.getCorreo().trim().toLowerCase();
        if (usuarioRepository.existsByCorreoIgnoreCaseAndIdNot(correoLimpio, id)) {
            throw new IllegalArgumentException(
                    "Ya existe otro usuario registrado con el correo: " + correoLimpio);
        }

        if (correoAdminActual != null
                && usuario.getCorreo().equalsIgnoreCase(correoAdminActual)
                && !Integer.valueOf(1).equals(request.getRolId())) {
            throw new IllegalArgumentException(
                    "No puedes cambiar tu propio rol de administrador mientras tienes la sesión activa.");
        }

        Rol nuevoRol = rolRepository.findById(request.getRolId())
                .orElseThrow(() -> new ResourceNotFoundException("Rol no encontrado con ID: " + request.getRolId()));

        usuario.setNombre(request.getNombre().trim());
        usuario.setCorreo(correoLimpio);
        usuario.setRol(nuevoRol);

        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            String nuevaPassword = request.getPassword().trim();
            if (nuevaPassword.length() < 8) {
                throw new IllegalArgumentException(
                        "La nueva contraseña debe tener al menos 8 caracteres.");
            }
            usuario.setPasswordHash(passwordEncoder.encode(nuevaPassword));
        }

        return usuarioMapper.toResponse(usuarioRepository.save(usuario));
    }

    @Transactional
    public UsuarioResponse actualizarRol(String id, Integer rolId, String correoAdminActual) {
        Usuario usuario = buscarUsuarioPorId(id);

        if (correoAdminActual != null
                && usuario.getCorreo().equalsIgnoreCase(correoAdminActual)
                && !Integer.valueOf(1).equals(rolId)) {
            throw new IllegalArgumentException(
                    "No puedes cambiar tu propio rol de administrador mientras tienes la sesión activa.");
        }

        Rol nuevoRol = rolRepository.findById(rolId)
                .orElseThrow(() -> new ResourceNotFoundException("Rol no encontrado con ID: " + rolId));

        usuario.setRol(nuevoRol);
        return usuarioMapper.toResponse(usuarioRepository.save(usuario));
    }

    @Transactional
    public UsuarioResponse alternarEstado(String id) {
        Usuario usuario = buscarUsuarioPorId(id);
        String nuevoEstado = "ACTIVO".equalsIgnoreCase(usuario.getEstado()) ? "BAJA" : "ACTIVO";
        usuario.setEstado(nuevoEstado);
        return usuarioMapper.toResponse(usuarioRepository.save(usuario));
    }

    private Usuario buscarUsuarioPorId(String id) {
        return usuarioRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado con ID: " + id));
    }

    private void desasignarMesas(String usuarioId) {
        List<Mesa> mesasAsignadas = mesaRepository.findByMeseroId(usuarioId);
        if (mesasAsignadas.isEmpty()) return;
        for (Mesa mesa : mesasAsignadas) {
            mesa.setMesero(null);
        }
        mesaRepository.saveAll(mesasAsignadas);
    }

    private void reasignarHistorialSiExiste(String usuarioId, String correoAdminActual) {
        List<OrdenComanda> ordenes = ordenComandaRepository.findByMeseroId(usuarioId);
        List<CorteCaja> cortes = corteCajaRepository.findByResponsableId(usuarioId);
        if (ordenes.isEmpty() && cortes.isEmpty()) return;

        Usuario reemplazo = (correoAdminActual != null)
                ? usuarioRepository.findByCorreo(correoAdminActual)
                        .orElseThrow(() -> new ResourceNotFoundException(
                                "No se encontró el administrador actual para reasignar historial"))
                : usuarioRepository.findAll().stream()
                        .filter(u -> !u.getId().equals(usuarioId))
                        .findFirst()
                        .orElseThrow(() -> new IllegalArgumentException(
                                "No es posible eliminar el único usuario con registros históricos."));

        if (!ordenes.isEmpty()) {
            ordenes.forEach(orden -> orden.setMesero(reemplazo));
            ordenComandaRepository.saveAll(ordenes);
        }
        if (!cortes.isEmpty()) {
            cortes.forEach(corte -> corte.setResponsable(reemplazo));
            corteCajaRepository.saveAll(cortes);
        }
    }

    private boolean coincideBusqueda(Usuario u, String search) {
        if (search == null || search.isBlank()) return true;
        String q = search.trim().toLowerCase();
        return u.getNombre().toLowerCase().contains(q)
                || u.getCorreo().toLowerCase().contains(q)
                || (u.getRol() != null && u.getRol().getNombre().toLowerCase().contains(q));
    }

    private boolean coincideEstado(Usuario u, String estado) {
        if (estado == null || estado.isBlank() || "Todos".equalsIgnoreCase(estado)) return true;
        return u.getEstado() != null && u.getEstado().equalsIgnoreCase(estado.trim());
    }
}
