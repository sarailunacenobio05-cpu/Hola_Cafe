package com.holacafe.repositories;

import com.holacafe.model.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UsuarioRepository extends JpaRepository<Usuario, String> {
    Optional<Usuario> findByCorreo(String correo);

    boolean existsByCorreo(String correo);

    boolean existsByCorreoIgnoreCaseAndIdNot(String correo, String id);

    List<Usuario> findByEstado(String estado);

    List<Usuario> findByRolNombre(String nombreRol);
}