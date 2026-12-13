package com.holacafe.mapper;

import com.holacafe.dto.UsuarioResponse;
import com.holacafe.model.Usuario;
import com.holacafe.util.DateRangeHelper;
import org.springframework.stereotype.Component;

@Component
public class UsuarioMapper {

    public UsuarioResponse toResponse(Usuario usuario) {
        String metodo = (usuario.getMetodoAcceso() != null && !usuario.getMetodoAcceso().isBlank())
                ? usuario.getMetodoAcceso()
                : "CORREO";
        String fechaReg = (usuario.getFechaRegistro() != null)
                ? usuario.getFechaRegistro().format(DateRangeHelper.FORMATO_FECHA_CORTA)
                : "—";
        return new UsuarioResponse(
                usuario.getId(),
                usuario.getNombre(),
                usuario.getCorreo(),
                usuario.getRol().getNombre(),
                usuario.getEstado(),
                usuario.getAvatarUrl(),
                metodo,
                fechaReg
        );
    }
}
