package com.holacafe.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;
import java.util.function.Function;

@Service
public class JwtService {

    @Value("${jwt.secret}")
    private String secretKey;

    @Value("${jwt.expiration-ms}")
    private long jwtExpiration;

    private SecretKey cachedSigningKey;

    @PostConstruct
    void initSigningKey() {
        byte[] keyBytes = Decoders.BASE64.decode(secretKey);
        this.cachedSigningKey = Keys.hmacShaKeyFor(keyBytes);
    }

    public String generarToken(String correo, String rol) {
        Map<String, Object> claims = new HashMap<>();
        claims.put("rol", rol);
        long ahora = System.currentTimeMillis();
        return Jwts.builder()
                .claims(claims)
                .subject(correo)
                .issuedAt(new Date(ahora))
                .expiration(new Date(ahora + jwtExpiration))
                .signWith(cachedSigningKey)
                .compact();
    }

    public Claims extraerTodosLosClaims(String token) {
        return Jwts.parser()
                .verifyWith(cachedSigningKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public String extraerCorreo(String token) {
        return extraerClaim(token, Claims::getSubject);
    }

    public String extraerRol(String token) {
        return extraerClaim(token, claims -> claims.get("rol", String.class));
    }

    public <T> T extraerClaim(String token, Function<Claims, T> claimsResolver) {
        return claimsResolver.apply(extraerTodosLosClaims(token));
    }

    public boolean esTokenValido(String token, String correoUsuario) {
        Claims claims = extraerTodosLosClaims(token);
        return esClaimValido(claims, correoUsuario);
    }

    public boolean esClaimValido(Claims claims, String correoUsuario) {
        String correo = claims.getSubject();
        Date expiracion = claims.getExpiration();
        return correo != null
                && correo.equals(correoUsuario)
                && expiracion != null
                && !expiracion.before(new Date());
    }
}
