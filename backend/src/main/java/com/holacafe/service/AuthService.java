package com.holacafe.service;

import com.holacafe.dto.AuthResponse;
import com.holacafe.dto.LoginRequest;
import com.holacafe.dto.RegistroUsuarioRequest;
import com.holacafe.dto.RestablecerPasswordRequest;
import com.holacafe.dto.UsuarioResponse;
import com.holacafe.exception.ResourceNotFoundException;
import com.holacafe.mapper.UsuarioMapper;
import com.holacafe.model.Rol;
import com.holacafe.model.TokenRecuperacion;
import com.holacafe.model.TokenRevocado;
import com.holacafe.model.Usuario;
import com.holacafe.repositories.RolRepository;
import com.holacafe.repositories.TokenRecuperacionRepository;
import com.holacafe.repositories.TokenRevocadoRepository;
import com.holacafe.repositories.UsuarioRepository;
import com.holacafe.security.JwtService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Service
@Slf4j
@RequiredArgsConstructor
public class AuthService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final UsuarioRepository usuarioRepository;
    private final RolRepository rolRepository;
    private final TokenRecuperacionRepository tokenRecuperacionRepository;
    private final TokenRevocadoRepository tokenRevocadoRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final GoogleTokenVerifier googleTokenVerifier;
    private final PasswordRecoveryEmailService recoveryEmailService;
    private final UsuarioMapper usuarioMapper;

    @Transactional
    public AuthResponse login(LoginRequest request) {
        UsuarioResponse usuario = autenticar(request);
        String token = jwtService.generarToken(usuario.getCorreo(), usuario.getRol());
        return new AuthResponse(token, usuario);
    }

    @Transactional
    public UsuarioResponse autenticar(LoginRequest request) {
        Usuario usuario = usuarioRepository.findByCorreo(request.getCorreo())
                .orElseThrow(() -> new BadCredentialsException("Correo o contraseña incorrectos"));

        if (!"ACTIVO".equalsIgnoreCase(usuario.getEstado())) {
            throw new BadCredentialsException("El usuario no se encuentra activo");
        }

        if (!passwordEncoder.matches(request.getPassword(), usuario.getPasswordHash())) {
            throw new BadCredentialsException("Correo o contraseña incorrectos");
        }

        usuario.setUltimoAcceso(LocalDateTime.now());
        usuarioRepository.save(usuario);
        return usuarioMapper.toResponse(usuario);
    }

    @Transactional
    public AuthResponse loginConGoogle(String idToken) {
        UsuarioResponse usuario = autenticarConGoogle(idToken);
        String token = jwtService.generarToken(usuario.getCorreo(), usuario.getRol());
        return new AuthResponse(token, usuario);
    }

    @Transactional
    public UsuarioResponse autenticarConGoogle(String idToken) {
        GoogleTokenVerifier.GoogleUserClaims claims = googleTokenVerifier.verify(idToken);

        return usuarioRepository.findByCorreo(claims.correo())
                .map(usuario -> actualizarUsuarioGoogleExistente(usuario, claims.foto()))
                .orElseGet(() -> crearUsuarioGoogle(claims));
    }

    private UsuarioResponse actualizarUsuarioGoogleExistente(Usuario usuario, String fotoGoogle) {
        if (!"ACTIVO".equalsIgnoreCase(usuario.getEstado())) {
            throw new BadCredentialsException("El usuario no se encuentra activo");
        }
        usuario.setUltimoAcceso(LocalDateTime.now());
        if ((usuario.getAvatarUrl() == null || usuario.getAvatarUrl().isBlank()) && !fotoGoogle.isBlank()) {
            usuario.setAvatarUrl(fotoGoogle);
        }
        return usuarioMapper.toResponse(usuarioRepository.save(usuario));
    }

    private UsuarioResponse crearUsuarioGoogle(GoogleTokenVerifier.GoogleUserClaims claims) {
        Rol rolMesero = rolRepository.findById(2)
                .orElseGet(() -> rolRepository.findAll().stream()
                        .filter(r -> r.getNombre() != null && r.getNombre().toUpperCase().contains("MESERO"))
                        .findFirst()
                        .orElseThrow(() -> new ResourceNotFoundException("Rol Mesero no encontrado")));

        Usuario nuevo = new Usuario();
        nuevo.setId(generarSiguienteIdUsuario());
        nuevo.setNombre(claims.nombre().isBlank() ? claims.correo().split("@")[0] : claims.nombre());
        nuevo.setCorreo(claims.correo());
        nuevo.setPasswordHash(passwordEncoder.encode("GOOGLE-" + UUID.randomUUID()));
        nuevo.setRol(rolMesero);
        nuevo.setEstado("ACTIVO");
        nuevo.setMetodoAcceso("GOOGLE");
        nuevo.setFechaRegistro(LocalDateTime.now());
        if (!claims.foto().isBlank()) {
            nuevo.setAvatarUrl(claims.foto());
        }
        nuevo.setUltimoAcceso(LocalDateTime.now());
        return usuarioMapper.toResponse(usuarioRepository.save(nuevo));
    }

    @Transactional
    public UsuarioResponse registrarUsuario(RegistroUsuarioRequest request) {
        if (usuarioRepository.existsByCorreo(request.getCorreo())) {
            throw new IllegalArgumentException("Ya existe un usuario registrado con ese correo");
        }

        Rol rol = rolRepository.findById(request.getRolId())
                .orElseThrow(() -> new ResourceNotFoundException("Rol no encontrado con ID: " + request.getRolId()));

        Usuario nuevo = new Usuario();
        nuevo.setId(generarSiguienteIdUsuario());
        nuevo.setNombre(request.getNombre());
        nuevo.setCorreo(request.getCorreo());
        nuevo.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        nuevo.setRol(rol);
        nuevo.setEstado("ACTIVO");
        nuevo.setMetodoAcceso("CORREO");
        nuevo.setFechaRegistro(LocalDateTime.now());
        nuevo.setUltimoAcceso(LocalDateTime.now());
        return usuarioMapper.toResponse(usuarioRepository.save(nuevo));
    }

    @Transactional
    public Map<String, Object> solicitarRecuperacion(String correo) {
        String correoLimpio = correo.trim().toLowerCase();
        Usuario usuario = usuarioRepository.findByCorreo(correoLimpio)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "No existe ninguna cuenta registrada con el correo: " + correoLimpio));

        if (!"ACTIVO".equalsIgnoreCase(usuario.getEstado())) {
            throw new IllegalArgumentException("La cuenta asociada a este correo no se encuentra activa.");
        }

        String codigo = String.format("%06d", SECURE_RANDOM.nextInt(1_000_000));
        TokenRecuperacion token = new TokenRecuperacion();
        token.setUsuario(usuario);
        token.setToken(codigo);
        token.setFechaExpiracion(LocalDateTime.now().plusMinutes(15));
        token.setUsado(false);
        tokenRecuperacionRepository.save(token);

        boolean enviadoPorCorreo = recoveryEmailService.enviarCodigoRecuperacion(
                usuario.getCorreo(),
                usuario.getNombre(),
                codigo
        );

        Map<String, Object> respuesta = new HashMap<>();
        respuesta.put("enviadoPorCorreo", enviadoPorCorreo);
        if (enviadoPorCorreo) {
            respuesta.put("mensaje", "Enviamos un código de 6 dígitos a " + usuario.getCorreo() + ". Revisa tu bandeja de entrada.");
        } else {
            log.info("Código de recuperación generado para {} (SMTP no disponible)", usuario.getCorreo());
            respuesta.put("mensaje", "Código generado correctamente. Como el servidor SMTP local no está configurado aún, te mostramos el código para pruebas.");
            respuesta.put("codigoDesarrollo", codigo);
        }
        return respuesta;
    }

    @Transactional
    public Map<String, Object> restablecerPassword(RestablecerPasswordRequest request) {
        String correoLimpio = request.getCorreo().trim().toLowerCase();
        String codigoLimpio = request.getCodigo().trim();

        TokenRecuperacion token = tokenRecuperacionRepository.findByToken(codigoLimpio)
                .orElseThrow(() -> new IllegalArgumentException("El código de verificación no es válido."));

        if (!token.getUsuario().getCorreo().equalsIgnoreCase(correoLimpio)) {
            throw new IllegalArgumentException("El código no corresponde al correo ingresado.");
        }
        if (Boolean.TRUE.equals(token.getUsado())) {
            throw new IllegalArgumentException("Este código ya fue utilizado. Solicita uno nuevo.");
        }
        if (token.getFechaExpiracion().isBefore(LocalDateTime.now())) {
            throw new IllegalArgumentException("El código ha expirado. Solicita uno nuevo.");
        }

        Usuario usuario = token.getUsuario();
        usuario.setPasswordHash(passwordEncoder.encode(request.getNuevaPassword()));
        usuarioRepository.save(usuario);

        token.setUsado(true);
        tokenRecuperacionRepository.save(token);

        Map<String, Object> respuesta = new HashMap<>();
        respuesta.put("mensaje", "Tu contraseña ha sido actualizada correctamente. Ya puedes iniciar sesión.");
        return respuesta;
    }

    @Transactional
    public void revocarToken(String authHeader) {
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            String jwt = authHeader.substring(7).trim();
            if (!jwt.isEmpty() && !tokenRevocadoRepository.existsByToken(jwt)) {
                TokenRevocado revocado = new TokenRevocado();
                revocado.setToken(jwt);
                revocado.setFechaRevocacion(LocalDateTime.now());
                tokenRevocadoRepository.save(revocado);
            }
        }
    }

    private String generarSiguienteIdUsuario() {
        int max = usuarioRepository.findAll().stream()
                .map(Usuario::getId)
                .filter(id -> id != null && id.startsWith("u-"))
                .mapToInt(id -> {
                    try {
                        return Integer.parseInt(id.substring(2));
                    } catch (NumberFormatException e) {
                        return 0;
                    }
                })
                .max()
                .orElse(5);
        return "u-" + (max + 1);
    }
}
