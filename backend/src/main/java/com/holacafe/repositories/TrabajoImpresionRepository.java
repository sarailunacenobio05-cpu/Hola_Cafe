package com.holacafe.repositories;

import com.holacafe.model.TrabajoImpresion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface TrabajoImpresionRepository extends JpaRepository<TrabajoImpresion, String> {
    List<TrabajoImpresion> findByEstadoOrderByCreadoEnAsc(String estado);
    void deleteByEstadoAndImpresoEnBefore(String estado, LocalDateTime limite);
}
