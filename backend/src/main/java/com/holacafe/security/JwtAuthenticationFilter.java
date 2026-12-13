package com.holacafe.security;

import com.holacafe.model.Usuario;
import com.holacafe.repositories.TokenRevocadoRepository;
import com.holacafe.repositories.UsuarioRepository;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Collections;

@Component
@Slf4j
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    public static final String JWT_ERROR_ATTR = "jwt_error";

    private final JwtService jwtService;
    private final UsuarioRepository usuarioRepository;
    private final TokenRevocadoRepository tokenRevocadoRepository;

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        final String authHeader = request.getHeader("Authorization");
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        final String jwt = authHeader.substring(7).trim();
        if (jwt.isEmpty() || tokenRevocadoRepository.existsByToken(jwt)) {
            request.setAttribute(JWT_ERROR_ATTR, "Token inválido o revocado");
            SecurityContextHolder.clearContext();
            filterChain.doFilter(request, response);
            return;
        }

        try {
            Claims claims = jwtService.extraerTodosLosClaims(jwt);
            String correo = claims.getSubject();

            if (correo != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                Usuario usuario = usuarioRepository.findByCorreo(correo).orElse(null);
                if (usuario != null
                        && "ACTIVO".equalsIgnoreCase(usuario.getEstado())
                        && jwtService.esClaimValido(claims, usuario.getCorreo())) {
                    String rol = claims.get("rol", String.class);
                    SimpleGrantedAuthority authority = new SimpleGrantedAuthority(
                            rol != null ? rol : usuario.getRol().getNombre());
                    AuthenticatedUserPrincipal principal = new AuthenticatedUserPrincipal(usuario);
                    UsernamePasswordAuthenticationToken authToken = new UsernamePasswordAuthenticationToken(
                            principal,
                            null,
                            Collections.singletonList(authority));
                    authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                    SecurityContextHolder.getContext().setAuthentication(authToken);
                }
            }
        } catch (JwtException | IllegalArgumentException ex) {
            log.warn("Token JWT rechazado en {}: {}", request.getRequestURI(), ex.getMessage());
            request.setAttribute(JWT_ERROR_ATTR, "Token expirado o inválido");
            SecurityContextHolder.clearContext();
        }

        filterChain.doFilter(request, response);
    }
}
