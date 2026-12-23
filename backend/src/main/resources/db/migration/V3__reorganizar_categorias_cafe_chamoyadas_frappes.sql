-- Reorganización de categorías: Café, Chamoyadas, Frappés y Frappés Especiales
-- Sin modificar precios de productos existentes

UPDATE categorias_menu SET nombre = 'Crepas y Waffles' WHERE id = 2;
UPDATE categorias_menu SET nombre = 'Café' WHERE id = 5;
UPDATE categorias_menu SET nombre = 'Chamoyadas' WHERE id = 9;
UPDATE categorias_menu SET nombre = 'Sodas Italianas' WHERE id = 10;

INSERT INTO categorias_menu (id, nombre, descripcion)
VALUES (17, 'Frappés Especiales', 'Frappés especiales ($75). Leche de avena, almendra o coco +$10')
ON DUPLICATE KEY UPDATE nombre = 'Frappés Especiales';

INSERT INTO categorias_menu (id, nombre, descripcion)
VALUES (18, 'Infusión Fría', 'Infusiones frías ($40)')
ON DUPLICATE KEY UPDATE nombre = 'Infusión Fría';

INSERT INTO categorias_menu (id, nombre, descripcion)
VALUES (19, 'Cervezas', 'Cervezas y bases preparadas')
ON DUPLICATE KEY UPDATE nombre = 'Cervezas';

INSERT INTO categorias_menu (id, nombre, descripcion)
VALUES (20, 'Crepas Saladas', 'Crepas saladas preparadas al momento')
ON DUPLICATE KEY UPDATE nombre = 'Crepas Saladas';

INSERT INTO categorias_menu (id, nombre, descripcion)
VALUES (21, 'Postres', 'Postres de la casa')
ON DUPLICATE KEY UPDATE nombre = 'Postres';

INSERT INTO categorias_menu (id, nombre, descripcion)
VALUES (22, 'Hamburguesas', 'Hamburguesas artesanales a la parrilla')
ON DUPLICATE KEY UPDATE nombre = 'Hamburguesas';

INSERT INTO categorias_menu (id, nombre, descripcion)
VALUES (23, 'Hot-Dogs', 'Hot dogs clásicos y especiales')
ON DUPLICATE KEY UPDATE nombre = 'Hot-Dogs';

INSERT INTO categorias_menu (id, nombre, descripcion)
VALUES (24, 'Ensaladas', 'Ensaladas frescas')
ON DUPLICATE KEY UPDATE nombre = 'Ensaladas';

UPDATE productos_menu
SET categoria_id = 1
WHERE categoria_id = 4
   OR id IN ('prod-29', 'prod-116', 'prod-30', 'prod-117', 'prod-31');

DELETE FROM categorias_menu WHERE id = 4;

UPDATE productos_menu
SET categoria_id = 22
WHERE id IN ('prod-4', 'prod-120', 'prod-121', 'prod-122', 'prod-123');

UPDATE productos_menu
SET categoria_id = 23
WHERE id IN ('prod-6', 'prod-124');

UPDATE productos_menu
SET categoria_id = 24
WHERE id IN ('prod-127', 'prod-128', 'prod-129');

UPDATE productos_menu
SET estado = 'OCULTO', precio = 0.00
WHERE id IN ('prod-125', 'prod-126', 'prod-130', 'prod-131', 'prod-75', 'prod-76', 'prod-77', 'prod-115', 'prod-101', 'prod-66');

-- Limpiar precios de las descripciones de productos
UPDATE productos_menu SET descripcion = 'Elige un sabor de la casa o ármala al gusto' WHERE id = 'prod-9';
UPDATE productos_menu SET descripcion = 'Elige un sabor de la casa o ármalo al gusto' WHERE id = 'prod-10';
UPDATE productos_menu SET descripcion = '12 mini hotcakes: elige Base, Fruta y Topping' WHERE id = 'prod-11';
UPDATE productos_menu SET descripcion = 'Café latte frío o caliente' WHERE id = 'prod-17';
UPDATE productos_menu SET descripcion = 'Latte con caramelo, frío o caliente' WHERE id = 'prod-43';
UPDATE productos_menu SET descripcion = 'Latte con vainilla, frío o caliente' WHERE id = 'prod-42';
UPDATE productos_menu SET descripcion = 'Té chai especiado con leche, frío o caliente' WHERE id = 'prod-46';
UPDATE productos_menu SET descripcion = 'Tisana aromática pétalo de rosa, caliente o fría' WHERE id = 'prod-106';
UPDATE productos_menu SET descripcion = 'Tisana frutal tropical, caliente o fría' WHERE id = 'prod-107';
UPDATE productos_menu SET descripcion = 'Tisana frutal de fresa y kiwi, caliente o fría' WHERE id = 'prod-108';
UPDATE productos_menu SET descripcion = 'Tisana frutal de frutos rojos, caliente o fría' WHERE id = 'prod-109';
UPDATE productos_menu SET descripcion = 'Frappé clásico de vainilla' WHERE id = 'prod-48';
UPDATE productos_menu SET descripcion = 'Frappé especiado de té chai' WHERE id = 'prod-49';
UPDATE productos_menu SET descripcion = 'Frappé de cajeta artesanal' WHERE id = 'prod-56';
UPDATE productos_menu SET descripcion = 'Frappé cremoso sabor rompope' WHERE id = 'prod-59';
UPDATE productos_menu SET descripcion = 'Frappé suave de caramelo' WHERE id = 'prod-60';
UPDATE productos_menu SET descripcion = 'Frappé especial inspirado en Chocorrol' WHERE id = 'prod-57';
UPDATE productos_menu SET descripcion = 'Frappé especial con fresa, chocolate y crema' WHERE id = 'prod-58';
UPDATE productos_menu SET descripcion = 'Frappé con galleta Oreo triturada' WHERE id = 'prod-52';
UPDATE productos_menu SET descripcion = 'Frappé cremoso de galleta Lotus Biscoff' WHERE id = 'prod-53';
UPDATE productos_menu SET descripcion = 'Frappé con galleta Chips Ahoy' WHERE id = 'prod-54';
UPDATE productos_menu SET descripcion = 'Frappé de avellana y chocolate estilo Ferrero' WHERE id = 'prod-55';
UPDATE productos_menu SET descripcion = 'Soda de mora azul con perlas explosivas' WHERE id = 'prod-110';
UPDATE productos_menu SET descripcion = 'Soda de mandarina con perlas explosivas' WHERE id = 'prod-111';
UPDATE productos_menu SET descripcion = 'Soda de kiwi con perlas explosivas' WHERE id = 'prod-66';
UPDATE productos_menu SET descripcion = 'Soda de manzana verde con perlas explosivas' WHERE id = 'prod-64';
UPDATE productos_menu SET descripcion = 'Soda de fresa con perlas explosivas' WHERE id = 'prod-65';
UPDATE productos_menu SET descripcion = 'Soda de frutos rojos con perlas explosivas' WHERE id = 'prod-112';
UPDATE productos_menu SET descripcion = 'Smoothie tropical de piña y mango' WHERE id = 'prod-68';
UPDATE productos_menu SET descripcion = 'Smoothie de frutos rojos' WHERE id = 'prod-70';
UPDATE productos_menu SET descripcion = 'Smoothie de maracuyá' WHERE id = 'prod-71';
UPDATE productos_menu SET descripcion = 'Smoothie natural de fresa' WHERE id = 'prod-69';
UPDATE productos_menu SET descripcion = 'Limonada fresca (Natural o Mineral)' WHERE id = 'prod-78';
UPDATE productos_menu SET descripcion = 'Naranjada fresca (Natural o Mineral)' WHERE id = 'prod-79';
UPDATE productos_menu SET descripcion = 'Vino tinto con fruta picada (Copa o Jarra)' WHERE id = 'prod-86';

UPDATE productos_menu
SET categoria_id = 18
WHERE id IN ('prod-134', 'prod-135', 'prod-136', 'prod-137', 'prod-138');

UPDATE productos_menu
SET categoria_id = 19
WHERE id IN ('prod-91', 'prod-93', 'prod-92', 'prod-90', 'prod-113', 'prod-114');

UPDATE productos_menu
SET categoria_id = 20
WHERE id IN ('prod-36');

UPDATE productos_menu
SET categoria_id = 21
WHERE id IN ('prod-132', 'prod-133');

UPDATE productos_menu
SET categoria_id = 17
WHERE id IN ('prod-57', 'prod-58', 'prod-52', 'prod-53', 'prod-54', 'prod-55');

-- Capuchinos por separado conservando todas sus opciones de temperatura y leche (solo limpiar texto de precio en descripción)
UPDATE productos_menu SET descripcion = 'Capuchino frío o caliente' WHERE id = 'prod-16';
UPDATE productos_menu SET descripcion = 'Capuchino sabor cajeta, frío o caliente' WHERE id = 'prod-102';
UPDATE productos_menu SET descripcion = 'Capuchino sabor rompope, frío o caliente' WHERE id = 'prod-103';
UPDATE productos_menu SET descripcion = 'Capuchino sabor vainilla, frío o caliente' WHERE id = 'prod-104';
UPDATE productos_menu SET descripcion = 'Capuchino sabor chocolate, frío o caliente' WHERE id = 'prod-105';
