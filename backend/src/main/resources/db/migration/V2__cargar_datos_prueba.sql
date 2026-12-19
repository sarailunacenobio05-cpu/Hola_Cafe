-- HOLA CAFÉ - MIGRACIÓN V2: CARGA CONSOLIDADA DE DATOS INICIALES Y MENÚ COMPLETO
-- Contraseñas hasheadas con BCrypt

-- 1. ROLES
INSERT INTO roles (id, nombre) VALUES
(1, 'ROLE_ADMINISTRADOR'),
(2, 'ROLE_MESERO'),
(3, 'ROLE_COCINERO');

-- 2. USUARIOS (1 Administrador, 1 Mesero, 1 Cocina)
INSERT INTO usuarios (id, rol_id, nombre, correo, password_hash, estado, ultimo_acceso, avatar_url, metodo_acceso, fecha_registro) VALUES
('u-admin', 1, 'Dante Martínez', 'admin@holacafe.com', '$2a$10$wg5RZl/5f4ZCBPE84Mh4De8tBDVKFGv4fuHW/Ii4mTUWwLCxNyrvW', 'ACTIVO', NOW(), '/img/admin-avatar.jpg', 'CORREO', NOW()),
('u-2', 2, 'Gael Ortiz', 'gortiz@holacafe.com', '$2a$10$wg5RZl/5f4ZCBPE84Mh4De8tBDVKFGv4fuHW/Ii4mTUWwLCxNyrvW', 'ACTIVO', NOW(), NULL, 'CORREO', NOW()),
('u-cook1', 3, 'Cocina', 'cocina@holacafe.com', '$2a$10$wg5RZl/5f4ZCBPE84Mh4De8tBDVKFGv4fuHW/Ii4mTUWwLCxNyrvW', 'ACTIVO', NOW(), NULL, 'CORREO', NOW());

-- 3. CATEGORIAS_MENU (16 categorías)
INSERT INTO categorias_menu (id, nombre, descripcion) VALUES
(1, 'Alimentos Salados', 'Sándwiches, ciabattas, toast, hamburguesas, hot dogs, crepas y waffles salados'),
(2, 'Crepas y Waffles Dulces', 'Crepas y waffles con sabor de la casa o armados al gusto con extras'),
(3, 'Mini Hotcakes', 'Arma tu orden de 12 mini hotcakes con base, fruta, topping y extras'),
(4, 'Snacks y Botanas', 'Nachos, papas, alitas y salchipapas para compartir'),
(5, 'Hola Cafesito', 'Café frío o caliente. Leche de avena, almendra o coco +$10'),
(6, 'Té', 'Infusiones frías o calientes'),
(7, 'Tisanas', 'Tisanas frutales y florales (caliente $40 / fría $45)'),
(8, 'Frappés', 'Frappés clásicos y especiales. Leche de avena, almendra o coco +$10'),
(9, 'Otras Bebidas Frappeadas', 'Bebidas frappeadas con chamoy y toque picosito'),
(10, 'Holi Soda', 'Sodas con perlas explosivas incluidas (extra de perlas +$10)'),
(11, 'Smoothies', 'Smoothies frutales ($55 base agua / $65 base leche)'),
(12, 'Skimos', 'Bebidas batidas cremosas estilo skimo'),
(13, 'Licuados', 'Licuados naturales preparados al momento'),
(14, 'Refresh', 'Limonadas y naranjadas naturales y minerales'),
(15, 'Coctelería', 'Carajillo, vino, clericot, mojito, mezcalina y bases preparadas'),
(16, 'Refrescos', 'Refrescos, jugos, aguas y cervezas');

-- 4. PRODUCTOS_MENU (84 productos del menú completo actualizado)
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

-- Hola Cafesito (5) - Frío o caliente (+$10 leche de avena, almendra o coco)
('prod-15', 5, 'Americano', 'Café americano frío o caliente', 30.00, 'DISPONIBLE', 1),
('prod-16', 5, 'Capuchino', 'Capuchino frío o caliente (leche de avena, almendra o coco +$10)', 40.00, 'DISPONIBLE', 1),
('prod-102', 5, 'Capuchino Cajeta', 'Capuchino sabor cajeta, frío o caliente (leche vegetal +$10)', 50.00, 'DISPONIBLE', 1),
('prod-103', 5, 'Capuchino Rompope', 'Capuchino sabor rompope, frío o caliente (leche vegetal +$10)', 50.00, 'DISPONIBLE', 1),
('prod-104', 5, 'Capuchino Vainilla', 'Capuchino sabor vainilla, frío o caliente (leche vegetal +$10)', 50.00, 'DISPONIBLE', 1),
('prod-105', 5, 'Capuchino Chocolate', 'Capuchino sabor chocolate, frío o caliente (leche vegetal +$10)', 50.00, 'DISPONIBLE', 1),
('prod-17', 5, 'Latte', 'Café latte frío o caliente (leche de avena, almendra o coco +$10)', 45.00, 'DISPONIBLE', 1),
('prod-43', 5, 'Caramel Latte', 'Latte con caramelo, frío o caliente (leche vegetal +$10)', 50.00, 'DISPONIBLE', 1),
('prod-42', 5, 'Vainilla Latte', 'Latte con vainilla, frío o caliente (leche vegetal +$10)', 50.00, 'DISPONIBLE', 1),
('prod-46', 5, 'Chai', 'Té chai especiado con leche, frío o caliente (leche vegetal +$10)', 45.00, 'DISPONIBLE', 1),

-- Té (6) - Frío o caliente ($25)
('prod-41', 6, 'Té Manzanilla', 'Infusión de manzanilla, frío o caliente', 25.00, 'DISPONIBLE', 0),
('prod-39', 6, 'Té Limón', 'Infusión de limón, frío o caliente', 25.00, 'DISPONIBLE', 0),
('prod-40', 6, 'Té Frutos Rojos', 'Infusión de frutos rojos, frío o caliente', 25.00, 'DISPONIBLE', 0),
('prod-38', 6, 'Té Manzana Canela', 'Infusión de manzana canela, frío o caliente', 25.00, 'DISPONIBLE', 0),

-- Tisanas (7) - Caliente $40 / Fría $45
('prod-106', 7, 'Tisana Pétalo de Rosa', 'Tisana aromática pétalo de rosa (caliente $40 / fría $45)', 40.00, 'DISPONIBLE', 0),
('prod-107', 7, 'Tisana Tropical', 'Tisana frutal tropical (caliente $40 / fría $45)', 40.00, 'DISPONIBLE', 0),
('prod-108', 7, 'Tisana Fresa Kiwi', 'Tisana frutal de fresa y kiwi (caliente $40 / fría $45)', 40.00, 'DISPONIBLE', 0),
('prod-109', 7, 'Tisana Frutos Rojos', 'Tisana frutal de frutos rojos (caliente $40 / fría $45)', 40.00, 'DISPONIBLE', 0),

-- Frappés (8) - (+$10 leche de avena, almendra o coco)
('prod-48', 8, 'Vainilla', 'Frappé clásico de vainilla (leche vegetal +$10)', 55.00, 'DISPONIBLE', 1),
('prod-49', 8, 'Chai', 'Frappé especiado de té chai (leche vegetal +$10)', 55.00, 'DISPONIBLE', 1),
('prod-56', 8, 'Cajeta', 'Frappé de cajeta artesanal (leche vegetal +$10)', 55.00, 'DISPONIBLE', 1),
('prod-59', 8, 'Rompope', 'Frappé cremoso sabor rompope (leche vegetal +$10)', 55.00, 'DISPONIBLE', 1),
('prod-60', 8, 'Caramelo', 'Frappé suave de caramelo (leche vegetal +$10)', 55.00, 'DISPONIBLE', 1),
('prod-57', 8, 'Chocorrol', 'Frappé especial inspirado en Chocorrol (leche vegetal +$10)', 65.00, 'DISPONIBLE', 1),
('prod-58', 8, 'Gansito', 'Frappé especial con fresa, chocolate y crema (leche vegetal +$10)', 65.00, 'DISPONIBLE', 1),
('prod-52', 8, 'Oreo', 'Frappé con galleta Oreo triturada (leche vegetal +$10)', 65.00, 'DISPONIBLE', 1),
('prod-53', 8, 'Lotus', 'Frappé cremoso de galleta Lotus Biscoff (leche vegetal +$10)', 65.00, 'DISPONIBLE', 1),
('prod-54', 8, 'Chips Ahoy', 'Frappé con galleta Chips Ahoy (leche vegetal +$10)', 65.00, 'DISPONIBLE', 1),
('prod-55', 8, 'Ferrero', 'Frappé de avellana y chocolate estilo Ferrero (leche vegetal +$10)', 65.00, 'DISPONIBLE', 1),

-- Otras Bebidas Frappeadas (9) - $65
('prod-61', 9, 'Tamarindo', 'Bebida frappeada de tamarindo con chamoy', 65.00, 'DISPONIBLE', 1),
('prod-62', 9, 'Pica Fresa', 'Bebida frappeada de pica fresa con chamoy', 65.00, 'DISPONIBLE', 1),
('prod-63', 9, 'Mango-Chamoy', 'Bebida frappeada de mango con chamoy', 65.00, 'DISPONIBLE', 1),

-- Holi Soda (10) - $60 todas con perlas explosivas (+$10 extra de perlas)
('prod-110', 10, 'Mora Azul', 'Soda de mora azul con perlas explosivas (extra de perlas +$10)', 60.00, 'DISPONIBLE', 0),
('prod-111', 10, 'Mandarina', 'Soda de mandarina con perlas explosivas (extra de perlas +$10)', 60.00, 'DISPONIBLE', 0),
('prod-66', 10, 'Kiwi', 'Soda de kiwi con perlas explosivas (extra de perlas +$10)', 60.00, 'DISPONIBLE', 0),
('prod-64', 10, 'Manzana Verde', 'Soda de manzana verde con perlas explosivas (extra de perlas +$10)', 60.00, 'DISPONIBLE', 0),
('prod-65', 10, 'Fresa', 'Soda de fresa con perlas explosivas (extra de perlas +$10)', 60.00, 'DISPONIBLE', 0),
('prod-112', 10, 'Frutos Rojos', 'Soda de frutos rojos con perlas explosivas (extra de perlas +$10)', 60.00, 'DISPONIBLE', 0),

-- Smoothies (11) - Base agua $55 / Base leche $65
('prod-68', 11, 'Tropical (Piña-Mango)', 'Smoothie tropical de piña y mango (base agua $55 / base leche $65)', 55.00, 'DISPONIBLE', 1),
('prod-70', 11, 'Frutos Rojos', 'Smoothie de frutos rojos (base agua $55 / base leche $65)', 55.00, 'DISPONIBLE', 1),
('prod-71', 11, 'Maracuyá', 'Smoothie de maracuyá (base agua $55 / base leche $65)', 55.00, 'DISPONIBLE', 1),
('prod-69', 11, 'Fresa', 'Smoothie natural de fresa (base agua $55 / base leche $65)', 55.00, 'DISPONIBLE', 1),

-- Skimos (12) - $45
('prod-74', 12, 'Choco-Mio', 'Skimo espumoso sabor chocolate (Choco-Mio)', 45.00, 'DISPONIBLE', 1),
('prod-72', 12, 'Vainilla', 'Skimo espumoso sabor vainilla', 45.00, 'DISPONIBLE', 1),
('prod-73', 12, 'Fresa', 'Skimo espumoso sabor fresa', 45.00, 'DISPONIBLE', 1),

-- Licuados (13)
('prod-75', 13, 'Plátano', 'Licuado fresco de plátano con leche', 65.00, 'DISPONIBLE', 1),
('prod-76', 13, 'Fresa', 'Licuado natural de fresa con leche', 65.00, 'DISPONIBLE', 1),
('prod-77', 13, 'Manzana-Avena', 'Licuado nutritivo de manzana con avena', 70.00, 'DISPONIBLE', 1),

-- Refresh (14)
('prod-78', 14, 'Limonada', 'Limonada fresca (Natural $40 / Mineral $45)', 40.00, 'DISPONIBLE', 0),
('prod-79', 14, 'Naranjada', 'Naranjada fresca (Natural $40 / Mineral $45)', 40.00, 'DISPONIBLE', 0),
('prod-80', 14, 'Limonada Mineral Frutos Rojos', 'Limonada mineral con frutos rojos', 55.00, 'DISPONIBLE', 0),

-- Coctelería (15)
('prod-88', 15, 'Carajillo', 'Espresso shakeado con licor de hierbas', 60.00, 'DISPONIBLE', 0),
('prod-85', 15, 'Copa de Vino', 'Copa de vino de la casa', 50.00, 'DISPONIBLE', 0),
('prod-86', 15, 'Clericot', 'Vino tinto con fruta picada (Copa $55 / Jarra $300)', 55.00, 'DISPONIBLE', 0),
('prod-87', 15, 'Mojito', 'Cóctel clásico de hierbabuena, limón y agua mineral', 60.00, 'DISPONIBLE', 1),
('prod-89', 15, 'Mezcalina', 'Cóctel artesanal de mezcal con frutas frescas', 55.00, 'DISPONIBLE', 1),
('prod-90', 15, 'Base Suero', 'Preparado base suero para bebida', 20.00, 'DISPONIBLE', 0),
('prod-113', 15, 'Base Cubana', 'Preparado base cubana para bebida', 25.00, 'DISPONIBLE', 0),
('prod-114', 15, 'Base Clamato', 'Preparado base clamato para bebida', 25.00, 'DISPONIBLE', 0),

-- Refrescos (16)
('prod-95', 16, 'Coca-Cola', 'Refresco Coca-Cola', 25.00, 'DISPONIBLE', 0),
('prod-96', 16, 'Coca-Cola Zero', 'Refresco Coca-Cola Zero sin azúcar', 25.00, 'DISPONIBLE', 0),
('prod-97', 16, 'Squirt', 'Refresco Squirt sabor toronja', 25.00, 'DISPONIBLE', 0),
('prod-98', 16, 'Agua Bonafont', 'Botella de agua purificada Bonafont', 15.00, 'DISPONIBLE', 0),
('prod-99', 16, 'Agua Mineral', 'Agua mineral gasificada', 30.00, 'DISPONIBLE', 0),
('prod-100', 16, 'Jugo Jumex', 'Jugo Jumex', 25.00, 'DISPONIBLE', 0),
('prod-115', 16, 'Jugo Boing', 'Jugo Boing', 25.00, 'DISPONIBLE', 0),
('prod-101', 16, 'Twist de Limón', 'Refresco Twist sabor limón', 25.00, 'DISPONIBLE', 0),
('prod-91', 16, 'Cerveza Modelo Negra', 'Cerveza Modelo Negra bien fría', 35.00, 'DISPONIBLE', 0),
('prod-93', 16, 'Cerveza Modelo Especial', 'Cerveza Modelo Especial bien fría', 35.00, 'DISPONIBLE', 0),
('prod-92', 16, 'Corona Cero', 'Cerveza Corona Cero sin alcohol bien fría', 30.00, 'DISPONIBLE', 0);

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
-- Hola Cafesito - Americano (Frío o caliente)
('prod-15', 'Caliente', 0.00),
('prod-15', 'Frío', 0.00),
-- Hola Cafesito - Capuchino
('prod-16', 'Caliente · Leche normal', 0.00),
('prod-16', 'Frío · Leche normal', 0.00),
('prod-16', 'Caliente · Leche de avena (+$10)', 10.00),
('prod-16', 'Frío · Leche de avena (+$10)', 10.00),
('prod-16', 'Caliente · Leche de almendra (+$10)', 10.00),
('prod-16', 'Frío · Leche de almendra (+$10)', 10.00),
('prod-16', 'Caliente · Leche de coco (+$10)', 10.00),
('prod-16', 'Frío · Leche de coco (+$10)', 10.00),
-- Hola Cafesito - Capuchino Cajeta
('prod-102', 'Caliente · Leche normal', 0.00),
('prod-102', 'Frío · Leche normal', 0.00),
('prod-102', 'Caliente · Leche de avena (+$10)', 10.00),
('prod-102', 'Frío · Leche de avena (+$10)', 10.00),
('prod-102', 'Caliente · Leche de almendra (+$10)', 10.00),
('prod-102', 'Frío · Leche de almendra (+$10)', 10.00),
('prod-102', 'Caliente · Leche de coco (+$10)', 10.00),
('prod-102', 'Frío · Leche de coco (+$10)', 10.00),
-- Hola Cafesito - Capuchino Rompope
('prod-103', 'Caliente · Leche normal', 0.00),
('prod-103', 'Frío · Leche normal', 0.00),
('prod-103', 'Caliente · Leche de avena (+$10)', 10.00),
('prod-103', 'Frío · Leche de avena (+$10)', 10.00),
('prod-103', 'Caliente · Leche de almendra (+$10)', 10.00),
('prod-103', 'Frío · Leche de almendra (+$10)', 10.00),
('prod-103', 'Caliente · Leche de coco (+$10)', 10.00),
('prod-103', 'Frío · Leche de coco (+$10)', 10.00),
-- Hola Cafesito - Capuchino Vainilla
('prod-104', 'Caliente · Leche normal', 0.00),
('prod-104', 'Frío · Leche normal', 0.00),
('prod-104', 'Caliente · Leche de avena (+$10)', 10.00),
('prod-104', 'Frío · Leche de avena (+$10)', 10.00),
('prod-104', 'Caliente · Leche de almendra (+$10)', 10.00),
('prod-104', 'Frío · Leche de almendra (+$10)', 10.00),
('prod-104', 'Caliente · Leche de coco (+$10)', 10.00),
('prod-104', 'Frío · Leche de coco (+$10)', 10.00),
-- Hola Cafesito - Capuchino Chocolate
('prod-105', 'Caliente · Leche normal', 0.00),
('prod-105', 'Frío · Leche normal', 0.00),
('prod-105', 'Caliente · Leche de avena (+$10)', 10.00),
('prod-105', 'Frío · Leche de avena (+$10)', 10.00),
('prod-105', 'Caliente · Leche de almendra (+$10)', 10.00),
('prod-105', 'Frío · Leche de almendra (+$10)', 10.00),
('prod-105', 'Caliente · Leche de coco (+$10)', 10.00),
('prod-105', 'Frío · Leche de coco (+$10)', 10.00),
-- Hola Cafesito - Latte
('prod-17', 'Caliente · Leche normal', 0.00),
('prod-17', 'Frío · Leche normal', 0.00),
('prod-17', 'Caliente · Leche de avena (+$10)', 10.00),
('prod-17', 'Frío · Leche de avena (+$10)', 10.00),
('prod-17', 'Caliente · Leche de almendra (+$10)', 10.00),
('prod-17', 'Frío · Leche de almendra (+$10)', 10.00),
('prod-17', 'Caliente · Leche de coco (+$10)', 10.00),
('prod-17', 'Frío · Leche de coco (+$10)', 10.00),
-- Hola Cafesito - Caramel Latte
('prod-43', 'Caliente · Leche normal', 0.00),
('prod-43', 'Frío · Leche normal', 0.00),
('prod-43', 'Caliente · Leche de avena (+$10)', 10.00),
('prod-43', 'Frío · Leche de avena (+$10)', 10.00),
('prod-43', 'Caliente · Leche de almendra (+$10)', 10.00),
('prod-43', 'Frío · Leche de almendra (+$10)', 10.00),
('prod-43', 'Caliente · Leche de coco (+$10)', 10.00),
('prod-43', 'Frío · Leche de coco (+$10)', 10.00),
-- Hola Cafesito - Vainilla Latte
('prod-42', 'Caliente · Leche normal', 0.00),
('prod-42', 'Frío · Leche normal', 0.00),
('prod-42', 'Caliente · Leche de avena (+$10)', 10.00),
('prod-42', 'Frío · Leche de avena (+$10)', 10.00),
('prod-42', 'Caliente · Leche de almendra (+$10)', 10.00),
('prod-42', 'Frío · Leche de almendra (+$10)', 10.00),
('prod-42', 'Caliente · Leche de coco (+$10)', 10.00),
('prod-42', 'Frío · Leche de coco (+$10)', 10.00),
-- Hola Cafesito - Chai
('prod-46', 'Caliente · Leche normal', 0.00),
('prod-46', 'Frío · Leche normal', 0.00),
('prod-46', 'Caliente · Leche de avena (+$10)', 10.00),
('prod-46', 'Frío · Leche de avena (+$10)', 10.00),
('prod-46', 'Caliente · Leche de almendra (+$10)', 10.00),
('prod-46', 'Frío · Leche de almendra (+$10)', 10.00),
('prod-46', 'Caliente · Leche de coco (+$10)', 10.00),
('prod-46', 'Frío · Leche de coco (+$10)', 10.00),
-- Té (Frío o caliente)
('prod-41', 'Caliente', 0.00),
('prod-41', 'Frío', 0.00),
('prod-39', 'Caliente', 0.00),
('prod-39', 'Frío', 0.00),
('prod-40', 'Caliente', 0.00),
('prod-40', 'Frío', 0.00),
('prod-38', 'Caliente', 0.00),
('prod-38', 'Frío', 0.00),
-- Tisanas (Caliente $40 / Fría $45)
('prod-106', 'Caliente', 0.00),
('prod-106', 'Frío (+$5)', 5.00),
('prod-107', 'Caliente', 0.00),
('prod-107', 'Frío (+$5)', 5.00),
('prod-108', 'Caliente', 0.00),
('prod-108', 'Frío (+$5)', 5.00),
('prod-109', 'Caliente', 0.00),
('prod-109', 'Frío (+$5)', 5.00),
-- Frappés (+$10 leche de avena, almendra o coco)
('prod-48', 'Leche normal', 0.00),
('prod-48', 'Leche de avena (+$10)', 10.00),
('prod-48', 'Leche de almendra (+$10)', 10.00),
('prod-48', 'Leche de coco (+$10)', 10.00),
('prod-49', 'Leche normal', 0.00),
('prod-49', 'Leche de avena (+$10)', 10.00),
('prod-49', 'Leche de almendra (+$10)', 10.00),
('prod-49', 'Leche de coco (+$10)', 10.00),
('prod-56', 'Leche normal', 0.00),
('prod-56', 'Leche de avena (+$10)', 10.00),
('prod-56', 'Leche de almendra (+$10)', 10.00),
('prod-56', 'Leche de coco (+$10)', 10.00),
('prod-59', 'Leche normal', 0.00),
('prod-59', 'Leche de avena (+$10)', 10.00),
('prod-59', 'Leche de almendra (+$10)', 10.00),
('prod-59', 'Leche de coco (+$10)', 10.00),
('prod-60', 'Leche normal', 0.00),
('prod-60', 'Leche de avena (+$10)', 10.00),
('prod-60', 'Leche de almendra (+$10)', 10.00),
('prod-60', 'Leche de coco (+$10)', 10.00),
('prod-57', 'Leche normal', 0.00),
('prod-57', 'Leche de avena (+$10)', 10.00),
('prod-57', 'Leche de almendra (+$10)', 10.00),
('prod-57', 'Leche de coco (+$10)', 10.00),
('prod-58', 'Leche normal', 0.00),
('prod-58', 'Leche de avena (+$10)', 10.00),
('prod-58', 'Leche de almendra (+$10)', 10.00),
('prod-58', 'Leche de coco (+$10)', 10.00),
('prod-52', 'Leche normal', 0.00),
('prod-52', 'Leche de avena (+$10)', 10.00),
('prod-52', 'Leche de almendra (+$10)', 10.00),
('prod-52', 'Leche de coco (+$10)', 10.00),
('prod-53', 'Leche normal', 0.00),
('prod-53', 'Leche de avena (+$10)', 10.00),
('prod-53', 'Leche de almendra (+$10)', 10.00),
('prod-53', 'Leche de coco (+$10)', 10.00),
('prod-54', 'Leche normal', 0.00),
('prod-54', 'Leche de avena (+$10)', 10.00),
('prod-54', 'Leche de almendra (+$10)', 10.00),
('prod-54', 'Leche de coco (+$10)', 10.00),
('prod-55', 'Leche normal', 0.00),
('prod-55', 'Leche de avena (+$10)', 10.00),
('prod-55', 'Leche de almendra (+$10)', 10.00),
('prod-55', 'Leche de coco (+$10)', 10.00),
-- Holi Soda (todas incluyen perlas explosivas, extra +$10)
('prod-110', 'Con perlas explosivas', 0.00),
('prod-110', 'Con perlas + Extra perlas (+$10)', 10.00),
('prod-111', 'Con perlas explosivas', 0.00),
('prod-111', 'Con perlas + Extra perlas (+$10)', 10.00),
('prod-66', 'Con perlas explosivas', 0.00),
('prod-66', 'Con perlas + Extra perlas (+$10)', 10.00),
('prod-64', 'Con perlas explosivas', 0.00),
('prod-64', 'Con perlas + Extra perlas (+$10)', 10.00),
('prod-65', 'Con perlas explosivas', 0.00),
('prod-65', 'Con perlas + Extra perlas (+$10)', 10.00),
('prod-112', 'Con perlas explosivas', 0.00),
('prod-112', 'Con perlas + Extra perlas (+$10)', 10.00),
-- Smoothies (Base agua $55 / Base leche $65)
('prod-68', 'Base agua', 0.00),
('prod-68', 'Base leche (+$10)', 10.00),
('prod-70', 'Base agua', 0.00),
('prod-70', 'Base leche (+$10)', 10.00),
('prod-71', 'Base agua', 0.00),
('prod-71', 'Base leche (+$10)', 10.00),
('prod-69', 'Base agua', 0.00),
('prod-69', 'Base leche (+$10)', 10.00),
-- Refresh variantes (Natural $40 / Mineral $45)
('prod-78', 'Natural', 0.00),
('prod-78', 'Mineral (+$5)', 5.00),
('prod-79', 'Natural', 0.00),
('prod-79', 'Mineral (+$5)', 5.00),
-- Clericot (Copa $55 / Jarra $300)
('prod-86', 'Copa', 0.00),
('prod-86', 'Jarra (+$245)', 245.00),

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

-- 6. MESAS (todas limpias y disponibles)
INSERT INTO mesas (id, numero, capacidad, estado, mesero_id) VALUES
('M01', 1, 2, 'Limpia / Disponible', NULL),
('M02', 2, 4, 'Limpia / Disponible', NULL),
('M03', 3, 2, 'Limpia / Disponible', NULL),
('M04', 4, 4, 'Limpia / Disponible', NULL),
('M05', 5, 6, 'Limpia / Disponible', NULL),
('M06', 6, 2, 'Limpia / Disponible', NULL),
('M07', 7, 4, 'Limpia / Disponible', NULL),
('M08', 8, 4, 'Limpia / Disponible', NULL),
('M09', 9, 8, 'Limpia / Disponible', NULL);

-- 7. BOTONES (Configuración limpia V4 con botón físico en Mesa 03)
INSERT INTO botones (id, nombre, mesa_id, bateria, estado) VALUES
('BOT-M03', 'Botón de Mesa 03', 'M03', 85, 'En línea');

-- 8. ESTADO_OPERATIVO (Estado inicial limpio para sincronización entre terminales)
INSERT INTO estado_operativo (clave, valor, version) VALUES
('cortesCaja', '[]', 1),
('ticketsRegistrados', '[]', 1),
('cocinaTickets', '[]', 1),
('barAlerts', '[]', 1),
('mesasAtendidas', '{}', 1),
('descuentos', '{}', 1),
('ultimoFolio', '1000', 1);
