-- HOLA CAFÉ - MIGRACIÓN V4: Cola de impresión persistente en MySQL

CREATE TABLE IF NOT EXISTS cola_impresion (
    id VARCHAR(36) PRIMARY KEY,
    tipo VARCHAR(20) NOT NULL DEFAULT 'THERMAL',
    folio VARCHAR(50) NOT NULL DEFAULT '',
    solicitado_por VARCHAR(100) NOT NULL DEFAULT 'Mesero',
    payload_json LONGTEXT NOT NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE',
    creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    impreso_en DATETIME NULL,
    INDEX idx_cola_impresion_estado (estado, creado_en)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
