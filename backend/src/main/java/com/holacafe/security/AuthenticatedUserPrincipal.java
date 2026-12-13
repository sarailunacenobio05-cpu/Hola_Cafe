package com.holacafe.security;

import com.holacafe.model.Usuario;
import lombok.Getter;
import lombok.RequiredArgsConstructor;

import java.security.Principal;

@Getter
@RequiredArgsConstructor
public class AuthenticatedUserPrincipal implements Principal {

    private final Usuario usuario;

    @Override
    public String getName() {
        return usuario.getCorreo();
    }
}
