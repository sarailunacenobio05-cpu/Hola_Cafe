package com.holacafe.repositories;

import com.holacafe.model.PushSuscripcion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PushSuscripcionRepository extends JpaRepository<PushSuscripcion, Long> {
    Optional<PushSuscripcion> findByEndpoint(String endpoint);
    void deleteByEndpoint(String endpoint);
    List<PushSuscripcion> findByRolIn(List<String> roles);
}
