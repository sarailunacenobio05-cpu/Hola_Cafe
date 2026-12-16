-- HOLA CAFÉ - RESPALDO COMPLETO DE BASE DE DATOS
-- Incluye DDL (16 tablas) y DML actualizado (menú completo).

CREATE DATABASE IF NOT EXISTS holacafe_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE holacafe_db;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS push_suscripciones;
DROP TABLE IF EXISTS estado_operativo;
DROP TABLE IF EXISTS tickets_cocina;
DROP TABLE IF EXISTS detalles_orden;
DROP TABLE IF EXISTS ordenes_comandas;
DROP TABLE IF EXISTS opciones_producto;
DROP TABLE IF EXISTS productos_menu;
DROP TABLE IF EXISTS categorias_menu;
DROP TABLE IF EXISTS alertas;
DROP TABLE IF EXISTS botones;
DROP TABLE IF EXISTS mesas;
DROP TABLE IF EXISTS cortes_caja;
DROP TABLE IF EXISTS tokens_revocados;
DROP TABLE IF EXISTS tokens_recuperacion;
DROP TABLE IF EXISTS usuarios;
DROP TABLE IF EXISTS roles;
SET FOREIGN_KEY_CHECKS = 1;
-- HOLA CAFÉ - MIGRACIÓN INICIAL V1: DDL CONSOLIDADO DE BASE DE DATOS (16 TABLAS)
-- Motor: MySQL

-- 1. TABLA ROLES
CREATE TABLE roles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. TABLA USUARIOS
CREATE TABLE usuarios (
    id VARCHAR(36) PRIMARY KEY,
    rol_id INT NOT NULL,
    nombre VARCHAR(120) NOT NULL,
    correo VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'ACTIVO',
    ultimo_acceso DATETIME NULL,
    avatar_url VARCHAR(255) NULL,
    metodo_acceso VARCHAR(30) NOT NULL DEFAULT 'CORREO',
    fecha_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_usuarios_rol FOREIGN KEY (rol_id) REFERENCES roles(id) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. TABLA TOKENS_RECUPERACION
CREATE TABLE tokens_recuperacion (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id VARCHAR(36) NOT NULL,
    token VARCHAR(255) NOT NULL,
    fecha_expiracion DATETIME NOT NULL,
    usado TINYINT(1) NOT NULL DEFAULT 0,
    CONSTRAINT fk_tokens_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. TABLA TOKENS_REVOCADOS (Blacklist para invalidar JWT en logout)
CREATE TABLE tokens_revocados (
    id INT AUTO_INCREMENT PRIMARY KEY,
    token VARCHAR(500) NOT NULL,
    fecha_revocacion DATETIME NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. TABLA CORTES_CAJA
CREATE TABLE cortes_caja (
    folio VARCHAR(50) PRIMARY KEY,
    responsable_id VARCHAR(36) NOT NULL,
    total_ventas DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    monto_efectivo DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    monto_tarjeta DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    monto_transferencia_qr DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    total_tickets INT NOT NULL DEFAULT 0,
    observaciones TEXT NULL,
    fecha DATETIME NOT NULL,
    CONSTRAINT fk_cortes_responsable FOREIGN KEY (responsable_id) REFERENCES usuarios(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. TABLA MESAS
CREATE TABLE mesas (
    id VARCHAR(20) PRIMARY KEY,
    numero INT NOT NULL UNIQUE,
    capacidad INT NOT NULL,
    estado VARCHAR(50) NOT NULL DEFAULT 'Limpia / Disponible',
    mesero_id VARCHAR(36) NULL,
    CONSTRAINT fk_mesas_mesero FOREIGN KEY (mesero_id) REFERENCES usuarios(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. TABLA BOTONES
CREATE TABLE botones (
    id VARCHAR(50) PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    mesa_id VARCHAR(20) NULL,
    bateria INT NOT NULL DEFAULT 100,
    estado VARCHAR(50) NOT NULL DEFAULT 'En línea',
    CONSTRAINT fk_dispositivos_mesa FOREIGN KEY (mesa_id) REFERENCES mesas(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. TABLA ALERTAS
CREATE TABLE alertas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    dispositivo_id VARCHAR(50) NOT NULL,
    mesa_id VARCHAR(20) NOT NULL,
    usuario_id VARCHAR(36) NULL,
    estado TINYINT(1) NOT NULL DEFAULT 1,
    fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_alertas_dispositivo FOREIGN KEY (dispositivo_id) REFERENCES botones(id) ON DELETE CASCADE,
    CONSTRAINT fk_alertas_mesa FOREIGN KEY (mesa_id) REFERENCES mesas(id) ON DELETE CASCADE,
    CONSTRAINT fk_alertas_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. TABLA CATEGORIAS_MENU
CREATE TABLE categorias_menu (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL UNIQUE,
    descripcion TEXT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. TABLA PRODUCTOS_MENU
CREATE TABLE productos_menu (
    id VARCHAR(36) PRIMARY KEY,
    categoria_id INT NOT NULL,
    nombre VARCHAR(120) NOT NULL,
    descripcion TEXT NULL,
    precio DECIMAL(10,2) NOT NULL,
    estado VARCHAR(30) NOT NULL DEFAULT 'DISPONIBLE',
    permite_notas_cocina TINYINT(1) NOT NULL DEFAULT 1,
    CONSTRAINT fk_productos_categoria FOREIGN KEY (categoria_id) REFERENCES categorias_menu(id) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. TABLA OPCIONES_PRODUCTO
CREATE TABLE opciones_producto (
    id INT AUTO_INCREMENT PRIMARY KEY,
    producto_id VARCHAR(36) NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    precio_extra DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    CONSTRAINT fk_opciones_producto FOREIGN KEY (producto_id) REFERENCES productos_menu(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. TABLA ORDENES_COMANDAS
CREATE TABLE ordenes_comandas (
    id VARCHAR(36) PRIMARY KEY,
    folio INT NOT NULL,
    mesa_id VARCHAR(20) NOT NULL,
    mesero_id VARCHAR(36) NOT NULL,
    corte_caja_id VARCHAR(50) NULL,
    estado VARCHAR(50) NOT NULL DEFAULT 'Abierta',
    subtotal DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    descuento_porcentaje DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    propina DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    total DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    metodo_pago VARCHAR(50) NULL,
    monto_pagado DECIMAL(10,2) NULL,
    cambio DECIMAL(10,2) NULL,
    telefono VARCHAR(20) NULL,
    revisado TINYINT(1) NOT NULL DEFAULT 0,
    fecha DATETIME NOT NULL,
    CONSTRAINT fk_ordenes_mesa FOREIGN KEY (mesa_id) REFERENCES mesas(id),
    CONSTRAINT fk_ordenes_mesero FOREIGN KEY (mesero_id) REFERENCES usuarios(id),
    CONSTRAINT fk_ordenes_corte FOREIGN KEY (corte_caja_id) REFERENCES cortes_caja(folio) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. TABLA DETALLES_ORDEN
CREATE TABLE detalles_orden (
    id INT AUTO_INCREMENT PRIMARY KEY,
    orden_id VARCHAR(36) NOT NULL,
    producto_id VARCHAR(36) NOT NULL,
    opcion_id INT NULL,
    cantidad INT NOT NULL DEFAULT 1,
    precio_unitario DECIMAL(10,2) NOT NULL,
    subtotal DECIMAL(10,2) NOT NULL,
    notas VARCHAR(255) NULL,
    completado TINYINT(1) NOT NULL DEFAULT 0,
    fecha_completado DATETIME NULL,
    CONSTRAINT fk_detalles_orden FOREIGN KEY (orden_id) REFERENCES ordenes_comandas(id) ON DELETE CASCADE,
    CONSTRAINT fk_detalles_producto FOREIGN KEY (producto_id) REFERENCES productos_menu(id),
    CONSTRAINT fk_detalles_opcion FOREIGN KEY (opcion_id) REFERENCES opciones_producto(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. TABLA TICKETS_COCINA
CREATE TABLE tickets_cocina (
    id VARCHAR(36) PRIMARY KEY,
    orden_id VARCHAR(36) NOT NULL,
    estado VARCHAR(50) NOT NULL DEFAULT 'Nuevas',
    fecha_creacion DATETIME NOT NULL,
    CONSTRAINT fk_tickets_orden FOREIGN KEY (orden_id) REFERENCES ordenes_comandas(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. TABLA ESTADO_OPERATIVO (Sincronización entre terminales)
CREATE TABLE IF NOT EXISTS estado_operativo (
    clave VARCHAR(64) PRIMARY KEY,
    valor LONGTEXT NOT NULL,
    version BIGINT NOT NULL DEFAULT 1,
    actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 16. TABLA PUSH_SUSCRIPCIONES (Web Push PWA iOS y Android)
CREATE TABLE IF NOT EXISTS push_suscripciones (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    usuario_id VARCHAR(64) NULL,
    rol VARCHAR(50) NOT NULL DEFAULT 'Mesero',
    endpoint VARCHAR(700) NOT NULL,
    p256dh VARCHAR(255) NOT NULL,
    auth VARCHAR(255) NOT NULL,
    creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_push_endpoint (endpoint(500))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- HOLA CAFÉ - MIGRACIÓN V2: CARGA CONSOLIDADA DE DATOS INICIALES Y MENÚ COMPLETO
-- Contraseñas hasheadas con BCrypt

-- 1. ROLES
INSERT INTO roles (id, nombre) VALUES
(1, 'ROLE_ADMINISTRADOR'),
(2, 'ROLE_MESERO'),
(3, 'ROLE_COCINERO');

-- 2. USUARIOS
INSERT INTO usuarios (id, rol_id, nombre, correo, password_hash, estado, ultimo_acceso, avatar_url, metodo_acceso, fecha_registro) VALUES
('u-admin', 1, 'Dante Martínez', 'admin@holacafe.com', '$2a$10$wg5RZl/5f4ZCBPE84Mh4De8tBDVKFGv4fuHW/Ii4mTUWwLCxNyrvW', 'ACTIVO', NOW(), '/img/admin-avatar.jpg', 'CORREO', NOW()),
('u-1', 2, 'David Huerta', 'dhuerta@holacafe.com', '$2a$10$wg5RZl/5f4ZCBPE84Mh4De8tBDVKFGv4fuHW/Ii4mTUWwLCxNyrvW', 'ACTIVO', NOW(), NULL, 'CORREO', NOW()),
('u-2', 2, 'Gael Ortiz', 'gortiz@holacafe.com', '$2a$10$wg5RZl/5f4ZCBPE84Mh4De8tBDVKFGv4fuHW/Ii4mTUWwLCxNyrvW', 'ACTIVO', NOW(), NULL, 'CORREO', NOW()),
('u-3', 2, 'Santiago Martinez', 'smartinez@holacafe.com', '$2a$10$wg5RZl/5f4ZCBPE84Mh4De8tBDVKFGv4fuHW/Ii4mTUWwLCxNyrvW', 'ACTIVO', NOW(), NULL, 'CORREO', NOW()),
('u-4', 2, 'Sarai Luna', 'sluna@holacafe.com', '$2a$10$wg5RZl/5f4ZCBPE84Mh4De8tBDVKFGv4fuHW/Ii4mTUWwLCxNyrvW', 'ACTIVO', NOW(), NULL, 'CORREO', NOW()),
('u-5', 2, 'Melissa Huerta', 'mhuerta@holacafe.com', '$2a$10$wg5RZl/5f4ZCBPE84Mh4De8tBDVKFGv4fuHW/Ii4mTUWwLCxNyrvW', 'ACTIVO', NOW(), NULL, 'CORREO', NOW()),
('u-6', 2, 'Osmar David', 'odavid@holacafe.com', '$2a$10$wg5RZl/5f4ZCBPE84Mh4De8tBDVKFGv4fuHW/Ii4mTUWwLCxNyrvW', 'BAJA', NOW(), NULL, 'CORREO', NOW()),
('u-7', 2, 'Cinthya Huerta', 'chuerta@holacafe.com', '$2a$10$wg5RZl/5f4ZCBPE84Mh4De8tBDVKFGv4fuHW/Ii4mTUWwLCxNyrvW', 'ACTIVO', NOW(), NULL, 'CORREO', NOW()),
('u-cook1', 3, 'Luis Angel', 'cocina@holacafe.com', '$2a$10$wg5RZl/5f4ZCBPE84Mh4De8tBDVKFGv4fuHW/Ii4mTUWwLCxNyrvW', 'ACTIVO', NOW(), NULL, 'CORREO', NOW()),
('u-cook2', 3, 'Susi Suyali', 'ssuyali@holacafe.com', '$2a$10$wg5RZl/5f4ZCBPE84Mh4De8tBDVKFGv4fuHW/Ii4mTUWwLCxNyrvW', 'ACTIVO', NOW(), NULL, 'CORREO', NOW());

-- 3. CATEGORIAS_MENU (16 categorías)
INSERT INTO categorias_menu (id, nombre, descripcion) VALUES
(1, 'Alimentos Salados', 'Sándwiches, ciabattas, toast, hamburguesas, hot dogs, crepas y waffles salados'),
(2, 'Crepas y Waffles Dulces', 'Crepas y waffles con sabor de la casa o armados al gusto con extras'),
(3, 'Mini Hotcakes', 'Arma tu orden de 12 mini hotcakes con base, fruta, topping y extras'),
(4, 'Snacks y Botanas', 'Nachos, papas, alitas y salchipapas para compartir'),
(5, 'Bebidas Calientes', 'Extracciones de espresso, americano, moka, cappuccino y lattes'),
(6, 'Té', 'Infusiones calientes frutales y herbales'),
(7, 'Bebidas Frías', 'Lattes fríos, matcha y chai en las rocas'),
(8, 'Frappés', 'Frappés clásicos y especiales'),
(9, 'Frappé Picoso', 'Frappés con chamoy y toque picosito'),
(10, 'Sodas Italianas', 'Sodas gasificadas con jarabes frutales'),
(11, 'Smoothies', 'Smoothies frutales preparados en agua o leche'),
(12, 'Skimos', 'Bebidas batidas cremosas estilo skimo'),
(13, 'Licuados', 'Licuados naturales preparados al momento'),
(14, 'Algo Fresco', 'Limonadas y naranjadas naturales, minerales y tropicales'),
(15, 'Coctelería', 'Vino, cocteles, cervezas y kombucha'),
(16, 'Otros', 'Refrescos en lata y aguas embotelladas');

-- 4. PRODUCTOS_MENU (86 productos del menú completo)
INSERT INTO productos_menu (id, categoria_id, nombre, descripcion, precio, estado, permite_notas_cocina) VALUES
-- Snacks y Botanas (4)
('prod-29', 4, 'Nachos', 'Totopos crujientes (Clásicos queso o Tocino)', 85.00, 'DISPONIBLE', 1),
('prod-30', 4, 'Papas', 'Orden de papas (Francesa, Gajo, Cajún o Queso-tocino)', 80.00, 'DISPONIBLE', 1),
('prod-31', 4, 'Alitas', 'Alitas doradas bañadas en salsa (BBQ o Búfalo)', 135.00, 'DISPONIBLE', 1),
('prod-32', 4, 'Salchipapas', 'Papas a la francesa acompañadas de salchicha dorada y aderezos', 85.00, 'DISPONIBLE', 1),

-- Alimentos Salados (1)
('prod-1', 1, 'Grill Cheese', 'Pan dorado a la plancha con mezcla de quesos fundidos', 110.00, 'DISPONIBLE', 1),
('prod-2', 1, 'Club Sándwich', 'Pollo a la plancha, tocino, lechuga, jitomate y aderezo especial', 150.00, 'DISPONIBLE', 1),
('prod-33', 1, 'Sándwich de Pollo', 'Pechuga de pollo a la plancha con vegetales frescos y aderezo', 135.00, 'DISPONIBLE', 1),
('prod-34', 1, 'Ciabatta', 'Pan ciabatta artesanal caliente (Jamón serrano, Pepperoni, Mozzarella o Chistorra)', 140.00, 'DISPONIBLE', 1),
('prod-35', 1, 'Toast', 'Pan tostado artesanal (Jamón serrano o Tocino)', 115.00, 'DISPONIBLE', 1),
('prod-4', 1, 'Hamburguesas', 'Hamburguesa artesanal a la parrilla (Clásica, Doble, Hawaiana o Argentina)', 165.00, 'DISPONIBLE', 1),
('prod-6', 1, 'Hot Dog', 'Hot dog gourmet en pan brioche (Clásico o Queso-tocino)', 95.00, 'DISPONIBLE', 1),
('prod-36', 1, 'Crepa Salada', 'Crepa salada preparada al momento (Pepperoni o Jamón de pavo)', 115.00, 'DISPONIBLE', 1),
('prod-37', 1, 'Waffle Salado', 'Waffle salado dorado (Pollo a la plancha o Hawaiano)', 120.00, 'DISPONIBLE', 1),

-- Crepas y Waffles Dulces (2)
('prod-9', 2, 'Crepa Dulce', 'Elige un sabor de la casa o ármala al gusto (topping extra +$5)', 115.00, 'DISPONIBLE', 1),
('prod-10', 2, 'Waffle Dulce', 'Elige un sabor de la casa o ármalo al gusto (topping extra +$5)', 110.00, 'DISPONIBLE', 1),

-- Mini Hotcakes (3)
('prod-11', 3, 'Arma Mini Hotcakes (12 pz)', '12 mini hotcakes: elige Base, Fruta y Topping (extra +$5 c/u)', 95.00, 'DISPONIBLE', 1),

-- Bebidas Calientes (5)
('prod-14', 5, 'Espresso', 'Shot concentrado de café de especialidad', 45.00, 'DISPONIBLE', 0),
('prod-15', 5, 'Americano', 'Espresso diluido en agua caliente a 90°C', 50.00, 'DISPONIBLE', 0),
('prod-18', 5, 'Moka', 'Espresso con chocolate artesanal y leche vaporizada', 75.00, 'DISPONIBLE', 1),
('prod-16', 5, 'Cappuccino', 'Espresso con leche espumada (Cajeta, Rompope, Vainilla o Crema irlandesa)', 70.00, 'DISPONIBLE', 1),
('prod-17', 5, 'Latte', 'Café con leche cremosa (Caramelo, Vainilla, Matcha latte o Chai)', 75.00, 'DISPONIBLE', 1),

-- Té (6)
('prod-38', 6, 'Té Manzana-Canela', 'Infusión caliente aromática de manzana y canela', 55.00, 'DISPONIBLE', 0),
('prod-39', 6, 'Té Durazno', 'Infusión caliente dulce de durazno natural', 55.00, 'DISPONIBLE', 0),
('prod-40', 6, 'Té Frutos Rojos', 'Infusión frutal caliente de moras y frutos rojos', 55.00, 'DISPONIBLE', 0),
('prod-41', 6, 'Té Manzanilla', 'Infusión herbal tradicional de manzanilla', 50.00, 'DISPONIBLE', 0),

-- Bebidas Frías (7)
('prod-26', 7, 'Iced Latte', 'Espresso frío con leche servido sobre hielo', 75.00, 'DISPONIBLE', 1),
('prod-42', 7, 'Iced Vainilla', 'Latte frío con jarabe de vainilla', 80.00, 'DISPONIBLE', 1),
('prod-43', 7, 'Iced Caramel', 'Latte frío con caramelo cremoso', 80.00, 'DISPONIBLE', 1),
('prod-44', 7, 'Strawberry Matcha Latte', 'Matcha ceremonial frío sobre leche y puré de fresa', 90.00, 'DISPONIBLE', 1),
('prod-45', 7, 'Matcha', 'Té verde matcha ceremonial japonés en las rocas', 85.00, 'DISPONIBLE', 1),
('prod-46', 7, 'Chai', 'Té chai especiado frío con leche sobre hielo', 80.00, 'DISPONIBLE', 1),

-- Frappés (8)
('prod-47', 8, 'Moka', 'Frappé cremoso de café y chocolate', 85.00, 'DISPONIBLE', 1),
('prod-48', 8, 'Vainilla', 'Frappé clásico con esencia de vainilla', 85.00, 'DISPONIBLE', 1),
('prod-49', 8, 'Chai', 'Frappé especiado de té chai', 85.00, 'DISPONIBLE', 1),
('prod-50', 8, 'Horchata Melón', 'Frappé cremoso de horchata con melón', 85.00, 'DISPONIBLE', 1),
('prod-51', 8, 'Chocolate Blanco', 'Frappé dulce de chocolate blanco', 85.00, 'DISPONIBLE', 1),
('prod-52', 8, 'Oreo', 'Frappé con galleta Oreo triturada', 90.00, 'DISPONIBLE', 1),
('prod-53', 8, 'Lotus', 'Frappé cremoso de galleta caramelizada Lotus Biscoff', 95.00, 'DISPONIBLE', 1),
('prod-54', 8, 'Chips Ahoy', 'Frappé con trozos de galleta con chispas de chocolate', 90.00, 'DISPONIBLE', 1),
('prod-55', 8, 'Ferrero', 'Frappé de avellana y chocolate estilo Ferrero', 95.00, 'DISPONIBLE', 1),
('prod-56', 8, 'Cajeta', 'Frappé de café y cajeta artesanal', 85.00, 'DISPONIBLE', 1),
('prod-57', 8, 'Chocorrol', 'Frappé especial inspirado en Chocorrol', 90.00, 'DISPONIBLE', 1),
('prod-58', 8, 'Gansito', 'Frappé especial con fresa, chocolate y crema', 90.00, 'DISPONIBLE', 1),
('prod-59', 8, 'Rompope', 'Frappé cremoso con sabor tradicional a rompope', 85.00, 'DISPONIBLE', 1),
('prod-60', 8, 'Caramelo', 'Frappé de café con caramelo suave', 85.00, 'DISPONIBLE', 1),

-- Frappé Picoso (9)
('prod-61', 9, 'Tamarindo-Pelón', 'Frappé frutal picoso con tamarindo y chamoy', 85.00, 'DISPONIBLE', 1),
('prod-62', 9, 'Pica-Fresa', 'Frappé de fresa enchilada con chamoy y chile', 85.00, 'DISPONIBLE', 1),
('prod-63', 9, 'Mango-Chamoy', 'Frappé de mango natural con chamoy y chile en polvo', 85.00, 'DISPONIBLE', 1),

-- Sodas Italianas (10)
('prod-64', 10, 'Manzana Verde', 'Soda italiana refrescante de manzana verde', 65.00, 'DISPONIBLE', 0),
('prod-65', 10, 'Fresa', 'Soda italiana gasificada con jarabe de fresa', 65.00, 'DISPONIBLE', 0),
('prod-66', 10, 'Kiwi', 'Soda italiana dulce-ácida de kiwi', 65.00, 'DISPONIBLE', 0),
('prod-67', 10, 'Maracuyá', 'Soda italiana de fruta de la pasión', 65.00, 'DISPONIBLE', 0),

-- Smoothies (11)
('prod-68', 11, 'Tropical', 'Smoothie tropical refrescante (Agua o Leche)', 75.00, 'DISPONIBLE', 1),
('prod-69', 11, 'Fresa', 'Smoothie natural de fresa (Agua o Leche)', 75.00, 'DISPONIBLE', 1),
('prod-70', 11, 'Frutos Rojos', 'Smoothie de moras y frutos rojos (Agua o Leche)', 75.00, 'DISPONIBLE', 1),
('prod-71', 11, 'Frambuesa', 'Smoothie frutal de frambuesa (Agua o Leche)', 75.00, 'DISPONIBLE', 1),

-- Skimos (12)
('prod-72', 12, 'Vainilla', 'Skimo espumoso sabor vainilla', 70.00, 'DISPONIBLE', 1),
('prod-73', 12, 'Fresa', 'Skimo espumoso sabor fresa', 70.00, 'DISPONIBLE', 1),
('prod-74', 12, 'Chocolate', 'Skimo espumoso sabor chocolate', 70.00, 'DISPONIBLE', 1),

-- Licuados (13)
('prod-75', 13, 'Plátano', 'Licuado fresco de plátano con leche', 65.00, 'DISPONIBLE', 1),
('prod-76', 13, 'Fresa', 'Licuado natural de fresa con leche', 65.00, 'DISPONIBLE', 1),
('prod-77', 13, 'Manzana-Avena', 'Licuado nutritivo de manzana con avena', 70.00, 'DISPONIBLE', 1),

-- Algo Fresco (14)
('prod-78', 14, 'Limonada', 'Limonada fresca preparada al momento (Natural o Mineral)', 50.00, 'DISPONIBLE', 0),
('prod-79', 14, 'Naranjada', 'Naranjada fresca (Natural o Mineral)', 55.00, 'DISPONIBLE', 0),
('prod-80', 14, 'Limonada Mineral Frutos Rojos', 'Limonada mineral con infusión de frutos rojos', 65.00, 'DISPONIBLE', 0),
('prod-81', 14, 'Limonada Mineral Pitahaya', 'Limonada mineral con pulpa de pitahaya', 65.00, 'DISPONIBLE', 0),
('prod-82', 14, 'Limonada Fresa Limón', 'Refrescante combinación de fresa y limón', 65.00, 'DISPONIBLE', 0),
('prod-83', 14, 'Limonada Frambuesa', 'Limonada fresca con toque de frambuesa', 65.00, 'DISPONIBLE', 0),
('prod-84', 14, 'Limonada Tropical', 'Limonada especial (Mango maracuyá o Hierbabuena)', 65.00, 'DISPONIBLE', 0),

-- Coctelería (15)
('prod-85', 15, 'Copa de Vino', 'Copa de vino tinto o blanco de la casa', 95.00, 'DISPONIBLE', 0),
('prod-86', 15, 'Clericot', 'Vino tinto con fruta picada y toque cítrico', 110.00, 'DISPONIBLE', 0),
('prod-87', 15, 'Mojito', 'Cóctel clásico de hierbabuena, limón y agua mineral', 105.00, 'DISPONIBLE', 1),
('prod-88', 15, 'Carajillo', 'Espresso shakeado con licor de hierbas', 120.00, 'DISPONIBLE', 0),
('prod-89', 15, 'Mezcalina', 'Cóctel artesanal de mezcal con frutas frescas', 115.00, 'DISPONIBLE', 1),
('prod-90', 15, 'Suero / Cubana / Clamato', 'Bebida preparada (Suero, Cubana o Clamato)', 75.00, 'DISPONIBLE', 1),
('prod-91', 15, 'Cerveza', 'Cerveza bien fría (Corona o Victoria)', 55.00, 'DISPONIBLE', 0),
('prod-92', 15, 'Cerveza 0', 'Cerveza sin alcohol bien fría', 55.00, 'DISPONIBLE', 0),
('prod-93', 15, 'Cerveza Artesanal', 'Cerveza artesanal de selección local', 85.00, 'DISPONIBLE', 0),
('prod-94', 15, 'Kombucha', 'Bebida fermentada natural probiótica', 75.00, 'DISPONIBLE', 0),

-- Otros (16)
('prod-95', 16, 'Coca-Cola Lata', 'Refresco Coca-Cola en lata de 355 ml', 35.00, 'DISPONIBLE', 0),
('prod-96', 16, 'Coca-Cola Zero Lata', 'Refresco Coca-Cola Zero sin azúcar en lata de 355 ml', 35.00, 'DISPONIBLE', 0),
('prod-97', 16, 'Mirinda Lata', 'Refresco Mirinda sabor naranja en lata de 355 ml', 35.00, 'DISPONIBLE', 0),
('prod-98', 16, 'Agua Ciel', 'Botella de agua purificada natural', 25.00, 'DISPONIBLE', 0),
('prod-99', 16, 'Agua Mineral Lata', 'Agua mineral gasificada en lata', 35.00, 'DISPONIBLE', 0),
('prod-100', 16, 'Ginger Lata', 'Refresco Ginger Ale en lata', 40.00, 'DISPONIBLE', 0),
('prod-101', 16, 'Twist', 'Refresco Twist en lata (Naranja o Limón)', 35.00, 'DISPONIBLE', 0);

-- 5. OPCIONES_PRODUCTO (139 variantes, sabores, armadores y extras +$5)
INSERT INTO opciones_producto (producto_id, nombre, precio_extra) VALUES
-- Nachos
('prod-29', 'Clásicos queso', 0.00),
('prod-29', 'Tocino', 0.00),
-- Papas
('prod-30', 'Francesa', 0.00),
('prod-30', 'Gajo', 0.00),
('prod-30', 'Cajún', 0.00),
('prod-30', 'Queso-tocino', 0.00),
-- Alitas
('prod-31', 'BBQ', 0.00),
('prod-31', 'Búfalo', 0.00),
-- Ciabatta
('prod-34', 'Jamón serrano', 0.00),
('prod-34', 'Pepperoni', 0.00),
('prod-34', 'Mozzarella', 0.00),
('prod-34', 'Chistorra', 0.00),
-- Toast
('prod-35', 'Jamón serrano', 0.00),
('prod-35', 'Tocino', 0.00),
-- Hamburguesas
('prod-4', 'Clásica', 0.00),
('prod-4', 'Doble', 0.00),
('prod-4', 'Hawaiana', 0.00),
('prod-4', 'Argentina', 0.00),
-- Hot Dog
('prod-6', 'Clásico', 0.00),
('prod-6', 'Queso-tocino', 0.00),
-- Crepa Salada
('prod-36', 'Pepperoni', 0.00),
('prod-36', 'Jamón de pavo', 0.00),
-- Waffle Salado
('prod-37', 'Pollo a la plancha', 0.00),
('prod-37', 'Hawaiano', 0.00),
-- Cappuccino
('prod-16', 'Cajeta', 0.00),
('prod-16', 'Rompope', 0.00),
('prod-16', 'Vainilla', 0.00),
('prod-16', 'Crema irlandesa', 0.00),
-- Latte
('prod-17', 'Caramelo', 0.00),
('prod-17', 'Vainilla', 0.00),
('prod-17', 'Matcha latte', 0.00),
('prod-17', 'Chai', 0.00),
-- Smoothies (Agua, Leche)
('prod-68', 'Agua', 0.00),
('prod-68', 'Leche', 0.00),
('prod-69', 'Agua', 0.00),
('prod-69', 'Leche', 0.00),
('prod-70', 'Agua', 0.00),
('prod-70', 'Leche', 0.00),
('prod-71', 'Agua', 0.00),
('prod-71', 'Leche', 0.00),
-- Algo Fresco variantes
('prod-78', 'Natural', 0.00),
('prod-78', 'Mineral', 0.00),
('prod-79', 'Natural', 0.00),
('prod-79', 'Mineral', 0.00),
('prod-84', 'Mango maracuyá', 0.00),
('prod-84', 'Hierbabuena', 0.00),
-- Coctelería variantes
('prod-90', 'Suero', 0.00),
('prod-90', 'Cubana', 0.00),
('prod-90', 'Clamato', 0.00),
('prod-91', 'Corona', 0.00),
('prod-91', 'Victoria', 0.00),
-- Twist variantes
('prod-101', 'Naranja', 0.00),
('prod-101', 'Limón', 0.00),

-- Arma Mini Hotcakes (12 pz): Base, Fruta, Topping + Extras ($5)
('prod-11', 'Base: Nutella', 0.00),
('prod-11', 'Base: Maple', 0.00),
('prod-11', 'Base: Cajeta', 0.00),
('prod-11', 'Base: Lechera', 0.00),
('prod-11', 'Base: Mermelada casera', 0.00),
('prod-11', 'Base: Chocolate blanco', 0.00),
('prod-11', 'Fruta: Fresa', 0.00),
('prod-11', 'Fruta: Uva', 0.00),
('prod-11', 'Fruta: Plátano', 0.00),
('prod-11', 'Fruta: Manzana', 0.00),
('prod-11', 'Topping: Nuez', 0.00),
('prod-11', 'Topping: Almendra', 0.00),
('prod-11', 'Topping: Lotus', 0.00),
('prod-11', 'Topping: Chispas de chocolate', 0.00),
('prod-11', 'Topping: Chips Ahoy', 0.00),
('prod-11', 'Topping: Chocorrol', 0.00),
('prod-11', 'Extra: Nuez', 5.00),
('prod-11', 'Extra: Almendra', 5.00),
('prod-11', 'Extra: Lotus', 5.00),
('prod-11', 'Extra: Chispas de chocolate', 5.00),
('prod-11', 'Extra: Chips Ahoy', 5.00),
('prod-11', 'Extra: Chocorrol', 5.00),

-- Crepa Dulce: Sabores de la casa + Armar al gusto + Extras ($5)
('prod-9', 'Sabor: Chocolate blanco con fresa', 0.00),
('prod-9', 'Sabor: Cajeta nuez', 0.00),
('prod-9', 'Sabor: Nutella frutos rojos', 0.00),
('prod-9', 'Sabor: Lotus', 0.00),
('prod-9', 'Sabor: Kinder Bueno', 0.00),
('prod-9', 'Sabor: Manzana canela', 0.00),
('prod-9', 'Sabor: Ferrero', 0.00),
('prod-9', 'Sabor: Choco banana', 0.00),
('prod-9', 'Sabor: Mermelada casera y frutos rojos', 0.00),
('prod-9', 'Sabor: Oreo y chocolate blanco', 0.00),
('prod-9', 'Base: Nutella', 0.00),
('prod-9', 'Base: Maple', 0.00),
('prod-9', 'Base: Cajeta', 0.00),
('prod-9', 'Base: Lechera', 0.00),
('prod-9', 'Base: Mermelada casera', 0.00),
('prod-9', 'Base: Chocolate blanco', 0.00),
('prod-9', 'Fruta: Fresa', 0.00),
('prod-9', 'Fruta: Uva', 0.00),
('prod-9', 'Fruta: Plátano', 0.00),
('prod-9', 'Fruta: Manzana', 0.00),
('prod-9', 'Topping: Nuez', 0.00),
('prod-9', 'Topping: Almendra', 0.00),
('prod-9', 'Topping: Lotus', 0.00),
('prod-9', 'Topping: Chispas de chocolate', 0.00),
('prod-9', 'Topping: Chips Ahoy', 0.00),
('prod-9', 'Topping: Chocorrol', 0.00),
('prod-9', 'Extra: Nuez', 5.00),
('prod-9', 'Extra: Almendra', 5.00),
('prod-9', 'Extra: Lotus', 5.00),
('prod-9', 'Extra: Chispas de chocolate', 5.00),
('prod-9', 'Extra: Chips Ahoy', 5.00),
('prod-9', 'Extra: Chocorrol', 5.00),

-- Waffle Dulce: Sabores de la casa + Armar al gusto + Extras ($5)
('prod-10', 'Sabor: Chocolate blanco con fresa', 0.00),
('prod-10', 'Sabor: Cajeta nuez', 0.00),
('prod-10', 'Sabor: Nutella frutos rojos', 0.00),
('prod-10', 'Sabor: Lotus', 0.00),
('prod-10', 'Sabor: Kinder Bueno', 0.00),
('prod-10', 'Sabor: Manzana canela', 0.00),
('prod-10', 'Sabor: Ferrero', 0.00),
('prod-10', 'Sabor: Choco banana', 0.00),
('prod-10', 'Sabor: Mermelada casera y frutos rojos', 0.00),
('prod-10', 'Sabor: Oreo y chocolate blanco', 0.00),
('prod-10', 'Base: Nutella', 0.00),
('prod-10', 'Base: Maple', 0.00),
('prod-10', 'Base: Cajeta', 0.00),
('prod-10', 'Base: Lechera', 0.00),
('prod-10', 'Base: Mermelada casera', 0.00),
('prod-10', 'Base: Chocolate blanco', 0.00),
('prod-10', 'Fruta: Fresa', 0.00),
('prod-10', 'Fruta: Uva', 0.00),
('prod-10', 'Fruta: Plátano', 0.00),
('prod-10', 'Fruta: Manzana', 0.00),
('prod-10', 'Topping: Nuez', 0.00),
('prod-10', 'Topping: Almendra', 0.00),
('prod-10', 'Topping: Lotus', 0.00),
('prod-10', 'Topping: Chispas de chocolate', 0.00),
('prod-10', 'Topping: Chips Ahoy', 0.00),
('prod-10', 'Topping: Chocorrol', 0.00),
('prod-10', 'Extra: Nuez', 5.00),
('prod-10', 'Extra: Almendra', 5.00),
('prod-10', 'Extra: Lotus', 5.00),
('prod-10', 'Extra: Chispas de chocolate', 5.00),
('prod-10', 'Extra: Chips Ahoy', 5.00),
('prod-10', 'Extra: Chocorrol', 5.00);

-- 6. MESAS
INSERT INTO mesas (id, numero, capacidad, estado, mesero_id) VALUES
('M01', 1, 2, 'Atendido', 'u-1'),
('M02', 2, 4, 'En Preparación', 'u-2'),
('M03', 3, 2, 'Limpia / Disponible', 'u-3'),
('M04', 4, 4, 'Pidiendo Cuenta', 'u-2'),
('M05', 5, 6, 'En Consumo', 'u-4'),
('M06', 6, 2, 'En Consumo', 'u-1'),
('M07', 7, 4, 'Atendido', 'u-5'),
('M08', 8, 4, 'Reservada', 'u-3'),
('M09', 9, 8, 'En Preparación', 'u-4');

-- 7. BOTONES (Configuración limpia V4 con botón físico en Mesa 03)
INSERT INTO botones (id, nombre, mesa_id, bateria, estado) VALUES
('BOT-M03', 'Botón de Mesa 03', 'M03', 85, 'En línea');

-- 8. CORTES_CAJA
INSERT INTO cortes_caja (folio, responsable_id, total_ventas, monto_efectivo, monto_tarjeta, monto_transferencia_qr, total_tickets, observaciones, fecha) VALUES
('CORTE-2026-1102', 'u-admin', 21400.00, 8900.00, 12500.00, 0.00, 58, 'Cuadre exacto sin incidencias', '2026-11-02 22:40:00'),
('CORTE-2026-1103', 'u-admin', 14210.00, 5100.00, 9110.00, 0.00, 36, 'Turno matutino y vespertino', '2026-11-03 22:20:00'),
('CORTE-2026-1104', 'u-admin', 19350.00, 7850.00, 11500.00, 0.00, 51, 'Diferencia de -$50 en moneda suelta', '2026-11-04 22:15:00'),
('CORTE-2026-1105', 'u-admin', 16840.00, 6420.00, 10420.00, 0.00, 42, 'Cierre sin diferencias', '2026-11-05 22:30:00');

-- 9. ORDENES_COMANDAS
INSERT INTO ordenes_comandas (id, folio, mesa_id, mesero_id, corte_caja_id, estado, subtotal, descuento_porcentaje, propina, total, metodo_pago, monto_pagado, cambio, telefono, revisado, fecha) VALUES
('ord-101', 1035, 'M01', 'u-1', NULL, 'Enviada', 370.00, 0.00, 37.00, 407.00, NULL, NULL, NULL, '+525512345678', 0, NOW()),
('ord-102', 1037, 'M02', 'u-2', NULL, 'En preparación', 320.00, 0.00, 32.00, 352.00, NULL, NULL, NULL, NULL, 0, NOW()),
('ord-104', 1039, 'M04', 'u-2', NULL, 'Por Cobrar', 660.00, 10.00, 59.40, 653.40, 'Terminal Bancaria', 653.40, 0.00, '+525598765432', 1, NOW()),
('ord-105', 1040, 'M05', 'u-4', NULL, 'Lista', 645.00, 0.00, 64.50, 709.50, NULL, NULL, NULL, NULL, 0, NOW());

-- 10. DETALLES_ORDEN
INSERT INTO detalles_orden (id, orden_id, producto_id, opcion_id, cantidad, precio_unitario, subtotal, notas, completado) VALUES
(1, 'ord-101', 'prod-17', NULL, 2, 75.00, 150.00, 'Vainilla', 1),
(2, 'ord-101', 'prod-10', NULL, 2, 110.00, 220.00, 'Sabor: Lotus', 1),
(3, 'ord-102', 'prod-1', NULL, 2, 110.00, 220.00, 'Pan bien dorado', 0),
(4, 'ord-102', 'prod-15', NULL, 2, 50.00, 100.00, 'Agua muy caliente', 1),
(5, 'ord-104', 'prod-4', NULL, 2, 165.00, 330.00, 'Clásica, término medio', 1),
(6, 'ord-104', 'prod-30', NULL, 2, 80.00, 160.00, 'Cajún extra crujientes', 1),
(7, 'ord-104', 'prod-47', NULL, 2, 85.00, 170.00, 'Con crema batida', 1),
(8, 'ord-105', 'prod-2', NULL, 3, 150.00, 450.00, 'Sin jitomate', 1),
(9, 'ord-105', 'prod-80', NULL, 3, 65.00, 195.00, 'Bien fría', 1);

-- 11. TICKETS_COCINA
INSERT INTO tickets_cocina (id, orden_id, estado, fecha_creacion) VALUES
('k-1', 'ord-102', 'En preparación', NOW()),
('k-2', 'ord-105', 'Listas', NOW());

