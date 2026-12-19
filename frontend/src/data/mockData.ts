import { MenuItem, User, IoTDevice, TableOrder, KitchenTicket, CashClosingRecord, TableInfo } from '../types';

export const INITIAL_USERS: User[] = [
  {
    id: 'u-admin',
    name: 'Dante M.',
    initials: 'DM',
    username: 'admin@holacafe.com',
    role: 'Administrador',
    shift: 'Turno completo',
    lastAccess: 'Hoy · 14:35',
    status: 'ACTIVO',
    avatar: '/img/admin-avatar.jpg'
  },
  {
    id: 'u-1',
    name: 'David Huerta',
    initials: 'DH',
    username: 'dhuerta',
    role: 'Mesero',
    shift: 'Turno matutino',
    lastAccess: 'Hoy · 14:20',
    status: 'ACTIVO',
  },
  {
    id: 'u-2',
    name: 'Gael Ortiz',
    initials: 'GO',
    username: 'gortiz',
    role: 'Mesero',
    shift: 'Turno vespertino',
    lastAccess: 'Hoy · 13:58',
    status: 'ACTIVO',
  },
  {
    id: 'u-3',
    name: 'Santiago Martinez',
    initials: 'SM',
    username: 'smartinez',
    role: 'Mesero',
    shift: 'Turno matutino',
    lastAccess: 'Hoy · 14:05',
    status: 'ACTIVO',
  },
  {
    id: 'u-4',
    name: 'Sarai Luna',
    initials: 'SL',
    username: 'sluna',
    role: 'Mesero',
    shift: 'Turno vespertino',
    lastAccess: 'Ayer · 22:10',
    status: 'ACTIVO',
  },
  {
    id: 'u-5',
    name: 'Melissa Huerta',
    initials: 'MH',
    username: 'mhuerta',
    role: 'Mesero',
    shift: 'Turno matutino',
    lastAccess: 'Hoy · 12:47',
    status: 'ACTIVO',
  },
  {
    id: 'u-6',
    name: 'Carlos Ramírez',
    initials: 'CR',
    username: 'cramirez',
    role: 'Mesero',
    shift: 'Turno vespertino',
    lastAccess: 'Hace 12 días',
    status: 'BAJA',
  },
  {
    id: 'u-cook',
    name: 'Rodrigo Gómez',
    initials: 'RG',
    username: 'cocina@holacafe.com',
    role: 'Cocinero',
    shift: 'Turno matutino',
    lastAccess: 'Hoy · 14:10',
    status: 'ACTIVO',
  }
];

const BASE_POSTRE_OPTIONS = [
  'Base: Nutella',
  'Base: Maple',
  'Base: Cajeta',
  'Base: Lechera',
  'Fruta: Fresa',
  'Fruta: Plátano',
  'Fruta: Durazno',
  'Fruta: Uva',
  'Topping: Nuez',
  'Topping: Almendra',
  'Topping: Lotus',
  'Topping: Chispas semiamargas',
  'Topping: Kranky',
];

const MINI_HOTCAKES_OPTIONS = [
  ...BASE_POSTRE_OPTIONS,
  'Extra: Nuez',
  'Extra: Almendra',
  'Extra: Lotus',
  'Extra: Chispas semiamargas',
  'Extra: Kranky',
];

const CREPA_WAFFLE_DULCE_OPTIONS = [
  'Sabor: Lechera - Durazno',
  'Sabor: Cajeta - Nuez',
  'Sabor: Nutella - Fresa',
  'Sabor: Choco - Banana',
  'Sabor: Mermelada casera - Frutos rojos (+$10)',
  'Sabor: Lotus (+$10)',
  'Sabor: Kinder Bueno (+$10)',
  'Sabor: Ferrero (+$10)',
  ...BASE_POSTRE_OPTIONS,
  'Extra: Helado (+$10)',
  'Extra: Topping Nuez (+$10)',
  'Extra: Topping Almendra (+$10)',
  'Extra: Topping Lotus (+$10)',
  'Extra: Topping Chispas semiamargas (+$10)',
  'Extra: Topping Kranky (+$10)',
];

export const INITIAL_MENU_ITEMS: MenuItem[] = [
  // Aperitivos
  { id: 'prod-29', name: 'Nachos Clásicos', category: 'Aperitivos', description: 'Totopos crujientes bañados en queso', price: 55.0, status: 'DISPONIBLE', allowKitchenNotes: true },
  { id: 'prod-116', name: 'Nachos Queso-Tocino', category: 'Aperitivos', description: 'Totopos crujientes con queso y tocino dorado', price: 70.0, status: 'DISPONIBLE', allowKitchenNotes: true },
  { id: 'prod-30', name: 'Papas a la Francesa', category: 'Aperitivos', description: 'Orden de papas a la francesa crujientes', price: 60.0, status: 'DISPONIBLE', allowKitchenNotes: true },
  { id: 'prod-117', name: 'Papas Gajo', category: 'Aperitivos', description: 'Orden de papas gajo sazonadas', price: 65.0, status: 'DISPONIBLE', allowKitchenNotes: true },
  { id: 'prod-31', name: 'Alitas (6 pz)', category: 'Aperitivos', description: '6 piezas de alitas (BBQ, Búfalo, Tamarindo Chipotle, Mango Habanero o Jamaica Morita)', price: 90.0, status: 'DISPONIBLE', options: ['BBQ', 'Búfalo', 'Tamarindo Chipotle', 'Mango Habanero', 'Jamaica Morita'], allowKitchenNotes: true },

  // Alimentos Salados
  { id: 'prod-1', name: 'Grill Cheese', category: 'Alimentos Salados', description: 'Pan dorado a la plancha con mezcla de quesos fundidos', price: 90.0, status: 'DISPONIBLE', allowKitchenNotes: true },
  { id: 'prod-2', name: 'Club Sándwich de Pollo', category: 'Alimentos Salados', description: 'Sándwich club con pollo a la plancha y vegetales frescos', price: 95.0, status: 'DISPONIBLE', allowKitchenNotes: true },
  { id: 'prod-34', name: 'Ciabatta Pepperoni', category: 'Alimentos Salados', description: 'Pan ciabatta artesanal caliente con pepperoni y queso', price: 95.0, status: 'DISPONIBLE', allowKitchenNotes: true },
  { id: 'prod-118', name: 'Ciabatta Jamón Serrano', category: 'Alimentos Salados', description: 'Pan ciabatta artesanal caliente con jamón serrano', price: 100.0, status: 'DISPONIBLE', allowKitchenNotes: true },
  { id: 'prod-119', name: 'Ciabatta Chistorra', category: 'Alimentos Salados', description: 'Pan ciabatta artesanal caliente con chistorra', price: 100.0, status: 'DISPONIBLE', allowKitchenNotes: true },
  { id: 'prod-4', name: 'Hamburguesa Clásica', category: 'Alimentos Salados', description: 'Hamburguesa artesanal clásica a la parrilla', price: 85.0, status: 'DISPONIBLE', allowKitchenNotes: true },
  { id: 'prod-120', name: 'Hamburguesa Hawaiana', category: 'Alimentos Salados', description: 'Hamburguesa artesanal con piña asada y jamón', price: 90.0, status: 'DISPONIBLE', allowKitchenNotes: true },
  { id: 'prod-121', name: 'Hamburguesa Arrachera', category: 'Alimentos Salados', description: 'Hamburguesa artesanal de carne arrachera', price: 95.0, status: 'DISPONIBLE', allowKitchenNotes: true },
  { id: 'prod-122', name: 'Hamburguesa Sirloin', category: 'Alimentos Salados', description: 'Hamburguesa artesanal de carne sirloin', price: 95.0, status: 'DISPONIBLE', allowKitchenNotes: true },
  { id: 'prod-123', name: 'Hamburguesa Argentina', category: 'Alimentos Salados', description: 'Hamburguesa artesanal estilo argentina', price: 110.0, status: 'DISPONIBLE', allowKitchenNotes: true },
  { id: 'prod-6', name: 'Hot Dog Clásico', category: 'Alimentos Salados', description: 'Hot dog clásico en pan suave', price: 45.0, status: 'DISPONIBLE', allowKitchenNotes: true },
  { id: 'prod-124', name: 'Hot Dog Queso-Tocino', category: 'Alimentos Salados', description: 'Hot dog con queso fundido y tocino dorado', price: 60.0, status: 'DISPONIBLE', allowKitchenNotes: true },
  { id: 'prod-125', name: 'Baguette de la Casa (Arrachera)', category: 'Alimentos Salados', description: 'Baguette especial de la casa con arrachera', price: 120.0, status: 'DISPONIBLE', allowKitchenNotes: true },
  { id: 'prod-36', name: 'Crepa Salada', category: 'Alimentos Salados', description: 'Crepa salada preparada al momento (Pepperoni o Jamón de pavo)', price: 65.0, status: 'DISPONIBLE', options: ['Pepperoni', 'Jamón de pavo'], allowKitchenNotes: true },
  { id: 'prod-126', name: 'Wrap de Pollo', category: 'Alimentos Salados', description: 'Wrap de tortilla con pollo a la plancha y vegetales frescos', price: 85.0, status: 'DISPONIBLE', allowKitchenNotes: true },
  { id: 'prod-127', name: 'Ensalada Clásica Panela', category: 'Alimentos Salados', description: 'Ensalada fresca clásica con queso panela', price: 75.0, status: 'DISPONIBLE', allowKitchenNotes: true },
  { id: 'prod-128', name: 'Ensalada Pera-Nuez', category: 'Alimentos Salados', description: 'Ensalada fresca con pera y nuez', price: 70.0, status: 'DISPONIBLE', allowKitchenNotes: true },
  { id: 'prod-129', name: 'Ensalada de Pollo', category: 'Alimentos Salados', description: 'Ensalada fresca con pechuga de pollo a la plancha', price: 80.0, status: 'DISPONIBLE', allowKitchenNotes: true },
  { id: 'prod-130', name: 'Focaccia Pechuga de Pavo', category: 'Alimentos Salados', description: 'Focaccia artesanal con pechuga de pavo', price: 90.0, status: 'DISPONIBLE', allowKitchenNotes: true },
  { id: 'prod-131', name: 'Focaccia Pepperoni', category: 'Alimentos Salados', description: 'Focaccia artesanal con pepperoni y queso', price: 90.0, status: 'DISPONIBLE', allowKitchenNotes: true },

  // Postres, Crepas y Waffles
  { id: 'prod-9', name: 'Crepa Dulce', category: 'Postres, Crepas y Waffles', description: 'Elige un sabor de la casa ($60 / $70) o ármala al gusto (helado o topping extra +$10)', price: 60.0, status: 'DISPONIBLE', options: CREPA_WAFFLE_DULCE_OPTIONS, allowKitchenNotes: true },
  { id: 'prod-10', name: 'Waffle Dulce', category: 'Postres, Crepas y Waffles', description: 'Elige un sabor de la casa ($60 / $70) o ármala al gusto (helado o topping extra +$10)', price: 60.0, status: 'DISPONIBLE', options: CREPA_WAFFLE_DULCE_OPTIONS, allowKitchenNotes: true },
  { id: 'prod-132', name: 'Pan Francés Frutos Rojos', category: 'Postres, Crepas y Waffles', description: 'Pan francés dorado acompañado de frutos rojos', price: 90.0, status: 'DISPONIBLE', allowKitchenNotes: true },
  { id: 'prod-133', name: 'Magnum Dubai Croissant', category: 'Postres, Crepas y Waffles', description: 'Croissant especial estilo Magnum Dubai', price: 55.0, status: 'DISPONIBLE', allowKitchenNotes: true },

  // Mini Hotcakes
  { id: 'prod-11', name: 'Arma tus Mini Hotcakes (12 pz)', category: 'Mini Hotcakes', description: '12 mini hotcakes: elige Base, Fruta y Topping (topping extra +$5)', price: 65.0, status: 'DISPONIBLE', options: MINI_HOTCAKES_OPTIONS, allowKitchenNotes: true },

  // Hola Cafesito (Frío o caliente; +$10 leche de avena, almendra o coco)
  { id: 'prod-15', name: 'Americano', category: 'Hola Cafesito', description: 'Café americano frío o caliente', price: 30.0, status: 'DISPONIBLE', options: ['Caliente', 'Frío'], allowKitchenNotes: true },
  { id: 'prod-16', name: 'Capuchino', category: 'Hola Cafesito', description: 'Capuchino frío o caliente (leche de avena, almendra o coco +$10)', price: 40.0, status: 'DISPONIBLE', options: ['Caliente · Leche normal', 'Frío · Leche normal', 'Caliente · Leche de avena (+$10)', 'Frío · Leche de avena (+$10)', 'Caliente · Leche de almendra (+$10)', 'Frío · Leche de almendra (+$10)', 'Caliente · Leche de coco (+$10)', 'Frío · Leche de coco (+$10)'], allowKitchenNotes: true },
  { id: 'prod-102', name: 'Capuchino Cajeta', category: 'Hola Cafesito', description: 'Capuchino sabor cajeta, frío o caliente (leche vegetal +$10)', price: 50.0, status: 'DISPONIBLE', options: ['Caliente · Leche normal', 'Frío · Leche normal', 'Caliente · Leche de avena (+$10)', 'Frío · Leche de avena (+$10)', 'Caliente · Leche de almendra (+$10)', 'Frío · Leche de almendra (+$10)', 'Caliente · Leche de coco (+$10)', 'Frío · Leche de coco (+$10)'], allowKitchenNotes: true },
  { id: 'prod-103', name: 'Capuchino Rompope', category: 'Hola Cafesito', description: 'Capuchino sabor rompope, frío o caliente (leche vegetal +$10)', price: 50.0, status: 'DISPONIBLE', options: ['Caliente · Leche normal', 'Frío · Leche normal', 'Caliente · Leche de avena (+$10)', 'Frío · Leche de avena (+$10)', 'Caliente · Leche de almendra (+$10)', 'Frío · Leche de almendra (+$10)', 'Caliente · Leche de coco (+$10)', 'Frío · Leche de coco (+$10)'], allowKitchenNotes: true },
  { id: 'prod-104', name: 'Capuchino Vainilla', category: 'Hola Cafesito', description: 'Capuchino sabor vainilla, frío o caliente (leche vegetal +$10)', price: 50.0, status: 'DISPONIBLE', options: ['Caliente · Leche normal', 'Frío · Leche normal', 'Caliente · Leche de avena (+$10)', 'Frío · Leche de avena (+$10)', 'Caliente · Leche de almendra (+$10)', 'Frío · Leche de almendra (+$10)', 'Caliente · Leche de coco (+$10)', 'Frío · Leche de coco (+$10)'], allowKitchenNotes: true },
  { id: 'prod-105', name: 'Capuchino Chocolate', category: 'Hola Cafesito', description: 'Capuchino sabor chocolate, frío o caliente (leche vegetal +$10)', price: 50.0, status: 'DISPONIBLE', options: ['Caliente · Leche normal', 'Frío · Leche normal', 'Caliente · Leche de avena (+$10)', 'Frío · Leche de avena (+$10)', 'Caliente · Leche de almendra (+$10)', 'Frío · Leche de almendra (+$10)', 'Caliente · Leche de coco (+$10)', 'Frío · Leche de coco (+$10)'], allowKitchenNotes: true },
  { id: 'prod-17', name: 'Latte', category: 'Hola Cafesito', description: 'Café latte frío o caliente (leche de avena, almendra o coco +$10)', price: 45.0, status: 'DISPONIBLE', options: ['Caliente · Leche normal', 'Frío · Leche normal', 'Caliente · Leche de avena (+$10)', 'Frío · Leche de avena (+$10)', 'Caliente · Leche de almendra (+$10)', 'Frío · Leche de almendra (+$10)', 'Caliente · Leche de coco (+$10)', 'Frío · Leche de coco (+$10)'], allowKitchenNotes: true },
  { id: 'prod-43', name: 'Caramel Latte', category: 'Hola Cafesito', description: 'Latte con caramelo, frío o caliente (leche vegetal +$10)', price: 50.0, status: 'DISPONIBLE', options: ['Caliente · Leche normal', 'Frío · Leche normal', 'Caliente · Leche de avena (+$10)', 'Frío · Leche de avena (+$10)', 'Caliente · Leche de almendra (+$10)', 'Frío · Leche de almendra (+$10)', 'Caliente · Leche de coco (+$10)', 'Frío · Leche de coco (+$10)'], allowKitchenNotes: true },
  { id: 'prod-42', name: 'Vainilla Latte', category: 'Hola Cafesito', description: 'Latte con vainilla, frío o caliente (leche vegetal +$10)', price: 50.0, status: 'DISPONIBLE', options: ['Caliente · Leche normal', 'Frío · Leche normal', 'Caliente · Leche de avena (+$10)', 'Frío · Leche de avena (+$10)', 'Caliente · Leche de almendra (+$10)', 'Frío · Leche de almendra (+$10)', 'Caliente · Leche de coco (+$10)', 'Frío · Leche de coco (+$10)'], allowKitchenNotes: true },
  { id: 'prod-46', name: 'Chai', category: 'Hola Cafesito', description: 'Té chai especiado con leche, frío o caliente (leche vegetal +$10)', price: 45.0, status: 'DISPONIBLE', options: ['Caliente · Leche normal', 'Frío · Leche normal', 'Caliente · Leche de avena (+$10)', 'Frío · Leche de avena (+$10)', 'Caliente · Leche de almendra (+$10)', 'Frío · Leche de almendra (+$10)', 'Caliente · Leche de coco (+$10)', 'Frío · Leche de coco (+$10)'], allowKitchenNotes: true },

  // Té (Frío o caliente - $25)
  { id: 'prod-41', name: 'Té Manzanilla', category: 'Té', description: 'Infusión de manzanilla, frío o caliente', price: 25.0, status: 'DISPONIBLE', options: ['Caliente', 'Frío'], allowKitchenNotes: false },
  { id: 'prod-39', name: 'Té Limón', category: 'Té', description: 'Infusión de limón, frío o caliente', price: 25.0, status: 'DISPONIBLE', options: ['Caliente', 'Frío'], allowKitchenNotes: false },
  { id: 'prod-40', name: 'Té Frutos Rojos', category: 'Té', description: 'Infusión de frutos rojos, frío o caliente', price: 25.0, status: 'DISPONIBLE', options: ['Caliente', 'Frío'], allowKitchenNotes: false },
  { id: 'prod-38', name: 'Té Manzana Canela', category: 'Té', description: 'Infusión de manzana canela, frío o caliente', price: 25.0, status: 'DISPONIBLE', options: ['Caliente', 'Frío'], allowKitchenNotes: false },

  // Tisanas (Caliente $40 / Fría $45)
  { id: 'prod-106', name: 'Tisana Pétalo de Rosa', category: 'Tisanas', description: 'Tisana aromática pétalo de rosa (caliente $40 / fría $45)', price: 40.0, status: 'DISPONIBLE', options: ['Caliente', 'Frío (+$5)'], allowKitchenNotes: false },
  { id: 'prod-107', name: 'Tisana Tropical', category: 'Tisanas', description: 'Tisana frutal tropical (caliente $40 / fría $45)', price: 40.0, status: 'DISPONIBLE', options: ['Caliente', 'Frío (+$5)'], allowKitchenNotes: false },
  { id: 'prod-108', name: 'Tisana Fresa Kiwi', category: 'Tisanas', description: 'Tisana frutal de fresa y kiwi (caliente $40 / fría $45)', price: 40.0, status: 'DISPONIBLE', options: ['Caliente', 'Frío (+$5)'], allowKitchenNotes: false },
  { id: 'prod-109', name: 'Tisana Frutos Rojos', category: 'Tisanas', description: 'Tisana frutal de frutos rojos (caliente $40 / fría $45)', price: 40.0, status: 'DISPONIBLE', options: ['Caliente', 'Frío (+$5)'], allowKitchenNotes: false },

  // Frappés (+$10 leche de avena, almendra o coco)
  { id: 'prod-48', name: 'Vainilla', category: 'Frappés', description: 'Frappé clásico de vainilla (leche vegetal +$10)', price: 55.0, status: 'DISPONIBLE', options: ['Leche normal', 'Leche de avena (+$10)', 'Leche de almendra (+$10)', 'Leche de coco (+$10)'], allowKitchenNotes: true },
  { id: 'prod-49', name: 'Chai', category: 'Frappés', description: 'Frappé especiado de té chai (leche vegetal +$10)', price: 55.0, status: 'DISPONIBLE', options: ['Leche normal', 'Leche de avena (+$10)', 'Leche de almendra (+$10)', 'Leche de coco (+$10)'], allowKitchenNotes: true },
  { id: 'prod-56', name: 'Cajeta', category: 'Frappés', description: 'Frappé de cajeta artesanal (leche vegetal +$10)', price: 55.0, status: 'DISPONIBLE', options: ['Leche normal', 'Leche de avena (+$10)', 'Leche de almendra (+$10)', 'Leche de coco (+$10)'], allowKitchenNotes: true },
  { id: 'prod-59', name: 'Rompope', category: 'Frappés', description: 'Frappé cremoso sabor rompope (leche vegetal +$10)', price: 55.0, status: 'DISPONIBLE', options: ['Leche normal', 'Leche de avena (+$10)', 'Leche de almendra (+$10)', 'Leche de coco (+$10)'], allowKitchenNotes: true },
  { id: 'prod-60', name: 'Caramelo', category: 'Frappés', description: 'Frappé suave de caramelo (leche vegetal +$10)', price: 55.0, status: 'DISPONIBLE', options: ['Leche normal', 'Leche de avena (+$10)', 'Leche de almendra (+$10)', 'Leche de coco (+$10)'], allowKitchenNotes: true },
  { id: 'prod-57', name: 'Chocorrol', category: 'Frappés', description: 'Frappé especial inspirado en Chocorrol (leche vegetal +$10)', price: 65.0, status: 'DISPONIBLE', options: ['Leche normal', 'Leche de avena (+$10)', 'Leche de almendra (+$10)', 'Leche de coco (+$10)'], allowKitchenNotes: true },
  { id: 'prod-58', name: 'Gansito', category: 'Frappés', description: 'Frappé especial con fresa, chocolate y crema (leche vegetal +$10)', price: 65.0, status: 'DISPONIBLE', options: ['Leche normal', 'Leche de avena (+$10)', 'Leche de almendra (+$10)', 'Leche de coco (+$10)'], allowKitchenNotes: true },
  { id: 'prod-52', name: 'Oreo', category: 'Frappés', description: 'Frappé con galleta Oreo triturada (leche vegetal +$10)', price: 65.0, status: 'DISPONIBLE', options: ['Leche normal', 'Leche de avena (+$10)', 'Leche de almendra (+$10)', 'Leche de coco (+$10)'], allowKitchenNotes: true },
  { id: 'prod-53', name: 'Lotus', category: 'Frappés', description: 'Frappé cremoso de galleta Lotus Biscoff (leche vegetal +$10)', price: 65.0, status: 'DISPONIBLE', options: ['Leche normal', 'Leche de avena (+$10)', 'Leche de almendra (+$10)', 'Leche de coco (+$10)'], allowKitchenNotes: true },
  { id: 'prod-54', name: 'Chips Ahoy', category: 'Frappés', description: 'Frappé con galleta Chips Ahoy (leche vegetal +$10)', price: 65.0, status: 'DISPONIBLE', options: ['Leche normal', 'Leche de avena (+$10)', 'Leche de almendra (+$10)', 'Leche de coco (+$10)'], allowKitchenNotes: true },
  { id: 'prod-55', name: 'Ferrero', category: 'Frappés', description: 'Frappé de avellana y chocolate estilo Ferrero (leche vegetal +$10)', price: 65.0, status: 'DISPONIBLE', options: ['Leche normal', 'Leche de avena (+$10)', 'Leche de almendra (+$10)', 'Leche de coco (+$10)'], allowKitchenNotes: true },

  // Otras Bebidas Frappeadas
  { id: 'prod-61', name: 'Tamarindo', category: 'Otras Bebidas Frappeadas', description: 'Bebida frappeada de tamarindo con chamoy', price: 65.0, status: 'DISPONIBLE', allowKitchenNotes: true },
  { id: 'prod-62', name: 'Pica Fresa', category: 'Otras Bebidas Frappeadas', description: 'Bebida frappeada de pica fresa con chamoy', price: 65.0, status: 'DISPONIBLE', allowKitchenNotes: true },
  { id: 'prod-63', name: 'Mango-Chamoy', category: 'Otras Bebidas Frappeadas', description: 'Bebida frappeada de mango con chamoy', price: 65.0, status: 'DISPONIBLE', allowKitchenNotes: true },

  // Holi Soda ($60 todas con perlas explosivas; extra de perlas +$10)
  { id: 'prod-110', name: 'Mora Azul', category: 'Holi Soda', description: 'Soda de mora azul con perlas explosivas (extra de perlas +$10)', price: 60.0, status: 'DISPONIBLE', options: ['Con perlas explosivas', 'Con perlas + Extra perlas (+$10)'], allowKitchenNotes: false },
  { id: 'prod-111', name: 'Mandarina', category: 'Holi Soda', description: 'Soda de mandarina con perlas explosivas (extra de perlas +$10)', price: 60.0, status: 'DISPONIBLE', options: ['Con perlas explosivas', 'Con perlas + Extra perlas (+$10)'], allowKitchenNotes: false },
  { id: 'prod-66', name: 'Kiwi', category: 'Holi Soda', description: 'Soda de kiwi con perlas explosivas (extra de perlas +$10)', price: 60.0, status: 'DISPONIBLE', options: ['Con perlas explosivas', 'Con perlas + Extra perlas (+$10)'], allowKitchenNotes: false },
  { id: 'prod-64', name: 'Manzana Verde', category: 'Holi Soda', description: 'Soda de manzana verde con perlas explosivas (extra de perlas +$10)', price: 60.0, status: 'DISPONIBLE', options: ['Con perlas explosivas', 'Con perlas + Extra perlas (+$10)'], allowKitchenNotes: false },
  { id: 'prod-65', name: 'Fresa', category: 'Holi Soda', description: 'Soda de fresa con perlas explosivas (extra de perlas +$10)', price: 60.0, status: 'DISPONIBLE', options: ['Con perlas explosivas', 'Con perlas + Extra perlas (+$10)'], allowKitchenNotes: false },
  { id: 'prod-112', name: 'Frutos Rojos', category: 'Holi Soda', description: 'Soda de frutos rojos con perlas explosivas (extra de perlas +$10)', price: 60.0, status: 'DISPONIBLE', options: ['Con perlas explosivas', 'Con perlas + Extra perlas (+$10)'], allowKitchenNotes: false },

  // Smoothies (Base agua $55 / Base leche $65)
  { id: 'prod-68', name: 'Tropical (Piña-Mango)', category: 'Smoothies', description: 'Smoothie tropical de piña y mango (base agua $55 / base leche $65)', price: 55.0, status: 'DISPONIBLE', options: ['Base agua', 'Base leche (+$10)'], allowKitchenNotes: true },
  { id: 'prod-70', name: 'Frutos Rojos', category: 'Smoothies', description: 'Smoothie de frutos rojos (base agua $55 / base leche $65)', price: 55.0, status: 'DISPONIBLE', options: ['Base agua', 'Base leche (+$10)'], allowKitchenNotes: true },
  { id: 'prod-71', name: 'Maracuyá', category: 'Smoothies', description: 'Smoothie de maracuyá (base agua $55 / base leche $65)', price: 55.0, status: 'DISPONIBLE', options: ['Base agua', 'Base leche (+$10)'], allowKitchenNotes: true },
  { id: 'prod-69', name: 'Fresa', category: 'Smoothies', description: 'Smoothie natural de fresa (base agua $55 / base leche $65)', price: 55.0, status: 'DISPONIBLE', options: ['Base agua', 'Base leche (+$10)'], allowKitchenNotes: true },

  // Skimos ($45)
  { id: 'prod-74', name: 'Choco-Mio', category: 'Skimos', description: 'Skimo espumoso sabor chocolate (Choco-Mio)', price: 45.0, status: 'DISPONIBLE', allowKitchenNotes: true },
  { id: 'prod-72', name: 'Vainilla', category: 'Skimos', description: 'Skimo espumoso sabor vainilla', price: 45.0, status: 'DISPONIBLE', allowKitchenNotes: true },
  { id: 'prod-73', name: 'Fresa', category: 'Skimos', description: 'Skimo espumoso sabor fresa', price: 45.0, status: 'DISPONIBLE', allowKitchenNotes: true },

  // Licuados
  { id: 'prod-75', name: 'Plátano', category: 'Licuados', description: 'Licuado fresco de plátano con leche', price: 65.0, status: 'DISPONIBLE', allowKitchenNotes: true },
  { id: 'prod-76', name: 'Fresa', category: 'Licuados', description: 'Licuado natural de fresa con leche', price: 65.0, status: 'DISPONIBLE', allowKitchenNotes: true },
  { id: 'prod-77', name: 'Manzana-Avena', category: 'Licuados', description: 'Licuado nutritivo de manzana con avena', price: 70.0, status: 'DISPONIBLE', allowKitchenNotes: true },

  // Refresh
  { id: 'prod-78', name: 'Limonada', category: 'Refresh', description: 'Limonada fresca (Natural $40 / Mineral $45)', price: 40.0, status: 'DISPONIBLE', options: ['Natural', 'Mineral (+$5)'], allowKitchenNotes: false },
  { id: 'prod-79', name: 'Naranjada', category: 'Refresh', description: 'Naranjada fresca (Natural $40 / Mineral $45)', price: 40.0, status: 'DISPONIBLE', options: ['Natural', 'Mineral (+$5)'], allowKitchenNotes: false },
  { id: 'prod-80', name: 'Limonada Mineral Frutos Rojos', category: 'Refresh', description: 'Limonada mineral con frutos rojos', price: 55.0, status: 'DISPONIBLE', allowKitchenNotes: false },

  // Coctelería
  { id: 'prod-88', name: 'Carajillo', category: 'Coctelería', description: 'Espresso shakeado con licor de hierbas', price: 60.0, status: 'DISPONIBLE', allowKitchenNotes: false },
  { id: 'prod-85', name: 'Copa de Vino', category: 'Coctelería', description: 'Copa de vino de la casa', price: 50.0, status: 'DISPONIBLE', allowKitchenNotes: false },
  { id: 'prod-86', name: 'Clericot', category: 'Coctelería', description: 'Vino tinto con fruta picada (Copa $55 / Jarra $300)', price: 55.0, status: 'DISPONIBLE', options: ['Copa', 'Jarra (+$245)'], allowKitchenNotes: false },
  { id: 'prod-87', name: 'Mojito', category: 'Coctelería', description: 'Cóctel clásico de hierbabuena, limón y agua mineral', price: 60.0, status: 'DISPONIBLE', allowKitchenNotes: true },
  { id: 'prod-89', name: 'Mezcalina', category: 'Coctelería', description: 'Cóctel artesanal de mezcal con frutas frescas', price: 55.0, status: 'DISPONIBLE', allowKitchenNotes: true },
  { id: 'prod-90', name: 'Base Suero', category: 'Coctelería', description: 'Preparado base suero para bebida', price: 20.0, status: 'DISPONIBLE', allowKitchenNotes: false },
  { id: 'prod-113', name: 'Base Cubana', category: 'Coctelería', description: 'Preparado base cubana para bebida', price: 25.0, status: 'DISPONIBLE', allowKitchenNotes: false },
  { id: 'prod-114', name: 'Base Clamato', category: 'Coctelería', description: 'Preparado base clamato para bebida', price: 25.0, status: 'DISPONIBLE', allowKitchenNotes: false },

  // Refrescos
  { id: 'prod-95', name: 'Coca-Cola', category: 'Refrescos', description: 'Refresco Coca-Cola', price: 25.0, status: 'DISPONIBLE', allowKitchenNotes: false },
  { id: 'prod-96', name: 'Coca-Cola Zero', category: 'Refrescos', description: 'Refresco Coca-Cola Zero sin azúcar', price: 25.0, status: 'DISPONIBLE', allowKitchenNotes: false },
  { id: 'prod-97', name: 'Squirt', category: 'Refrescos', description: 'Refresco Squirt sabor toronja', price: 25.0, status: 'DISPONIBLE', allowKitchenNotes: false },
  { id: 'prod-98', name: 'Agua Bonafont', category: 'Refrescos', description: 'Botella de agua purificada Bonafont', price: 15.0, status: 'DISPONIBLE', allowKitchenNotes: false },
  { id: 'prod-99', name: 'Agua Mineral', category: 'Refrescos', description: 'Agua mineral gasificada', price: 30.0, status: 'DISPONIBLE', allowKitchenNotes: false },
  { id: 'prod-100', name: 'Jugo Jumex', category: 'Refrescos', description: 'Jugo Jumex', price: 25.0, status: 'DISPONIBLE', allowKitchenNotes: false },
  { id: 'prod-115', name: 'Jugo Boing', category: 'Refrescos', description: 'Jugo Boing', price: 25.0, status: 'DISPONIBLE', allowKitchenNotes: false },
  { id: 'prod-101', name: 'Twist de Limón', category: 'Refrescos', description: 'Refresco Twist sabor limón', price: 25.0, status: 'DISPONIBLE', allowKitchenNotes: false },
  { id: 'prod-91', name: 'Cerveza Modelo Negra', category: 'Refrescos', description: 'Cerveza Modelo Negra bien fría', price: 35.0, status: 'DISPONIBLE', allowKitchenNotes: false },
  { id: 'prod-93', name: 'Cerveza Modelo Especial', category: 'Refrescos', description: 'Cerveza Modelo Especial bien fría', price: 35.0, status: 'DISPONIBLE', allowKitchenNotes: false },
  { id: 'prod-92', name: 'Corona Cero', category: 'Refrescos', description: 'Cerveza Corona Cero sin alcohol bien fría', price: 30.0, status: 'DISPONIBLE', allowKitchenNotes: false },
];

export const INITIAL_IOT_DEVICES: IoTDevice[] = [
  {
    id: 'BOT-M05',
    name: 'Botón de Mesa 09',
    tableId: 'M09',
    batteryPercentage: 8,
    status: 'Batería crítica',
    lastConnection: 'Hace 20 s',
  },
  {
    id: 'BOT-M07',
    name: 'Botón de Mesa 07',
    tableId: 'M07',
    batteryPercentage: 18,
    status: 'Batería baja',
    lastConnection: 'Hace 15 s',
  },
  {
    id: 'BOT-M08',
    name: 'Botón de Mesa 08',
    tableId: 'M08',
    batteryPercentage: 24,
    status: 'Batería baja',
    lastConnection: 'Hace 32 s',
  },
  {
    id: 'BOT-M06',
    name: 'Botón de Mesa 06',
    tableId: 'M06',
    batteryPercentage: 73,
    status: 'Sin conexión',
    lastConnection: 'Hace 28 min',
  },
  {
    id: 'BOT-M01',
    name: 'Botón de Mesa 01',
    tableId: 'M01',
    batteryPercentage: 92,
    status: 'En línea',
    lastConnection: 'Hace 10 s',
  },
  {
    id: 'BOT-M02',
    name: 'Botón de Mesa 02',
    tableId: 'M02',
    batteryPercentage: 98,
    status: 'En línea',
    lastConnection: 'Hace 18 s',
  },
  {
    id: 'BOT-M03',
    name: 'Botón de Mesa 03',
    tableId: 'M03',
    batteryPercentage: 85,
    status: 'En línea',
    lastConnection: 'Hace 12 s',
  },
  {
    id: 'BOT-M04',
    name: 'Botón de Mesa 04',
    tableId: 'M04',
    batteryPercentage: 88,
    status: 'En línea',
    lastConnection: 'Hace 25 s',
  },
  {
    id: 'BOT-M09',
    name: 'Botón de Mesa 05',
    tableId: 'M05',
    batteryPercentage: 91,
    status: 'En línea',
    lastConnection: 'Hace 5 s',
  }
];



export const INITIAL_TABLES: TableInfo[] = [
  {
    id: 'M01',
    number: 1,
    capacity: 2,
    guests: 2,
    waiterId: 'u-1',
    waiterName: 'David Huerta',
    status: 'Atendido',
    hasAlert: false,
    currentOrder: {
      id: 'ord-101',
      folio: 1035,
      tableId: 'M01',
      waiterId: 'u-1',
      waiterName: 'David Huerta',
      guestsCount: 2,
      createdAt: '14:15',
      timeElapsedMinutes: 18,
      status: 'Enviada',
      items: [
        { id: 'i-1', menuItemId: 'prod-8', name: 'Latte', price: 75.0, quantity: 2, selectedOption: 'Caramelo' },
        { id: 'i-2', menuItemId: 'prod-16', name: 'Croissant de Mantequilla', price: 55.0, quantity: 2 }
      ]
    }
  },
  {
    id: 'M02',
    number: 2,
    capacity: 4,
    guests: 3,
    waiterId: 'u-2',
    waiterName: 'Gael Ortiz',
    status: 'En Preparación',
    hasAlert: false,
    currentOrder: {
      id: 'ord-102',
      folio: 1036,
      tableId: 'M02',
      waiterId: 'u-2',
      waiterName: 'Gael Ortiz',
      guestsCount: 3,
      createdAt: '14:22',
      timeElapsedMinutes: 11,
      status: 'En preparación',
      items: [
        { id: 'i-3', menuItemId: 'prod-20', name: 'Chilaquiles Rojos con Pollo', price: 135.0, quantity: 2, notes: 'Sin cebolla' },
        { id: 'i-4', menuItemId: 'prod-15', name: 'Americano Especial', price: 45.0, quantity: 2 }
      ]
    }
  },
  {
    id: 'M03',
    number: 3,
    capacity: 2,
    guests: 0,
    waiterId: 'u-3',
    waiterName: 'Santiago Martinez',
    status: 'Limpia / Disponible',
    hasAlert: false,
  },
  {
    id: 'M04',
    number: 4,
    capacity: 4,
    guests: 4,
    waiterId: 'u-2',
    waiterName: 'Gael Ortiz',
    status: 'Pidiendo Cuenta',
    hasAlert: false,
    alertType: undefined,
    currentOrder: {
      id: 'ord-104',
      folio: 1037,
      tableId: 'M04',
      waiterId: 'u-2',
      waiterName: 'Gael Ortiz',
      guestsCount: 4,
      createdAt: '13:50',
      timeElapsedMinutes: 43,
      status: 'Por Cobrar',
      discountPercent: 0,
      tipPercent: 10,
      items: [
        { id: 'i-5', menuItemId: 'prod-3', name: 'Hamburguesa Clásica', price: 165.0, quantity: 2 },
        { id: 'i-6', menuItemId: 'prod-4', name: 'Hamburguesa Hawaiana', price: 175.0, quantity: 1 },
        { id: 'i-7', menuItemId: 'prod-2', name: 'Club Sandwich Clásico', price: 150.0, quantity: 1 },
        { id: 'i-8', menuItemId: 'prod-5', name: 'Papas Gajo', price: 95.0, quantity: 1 },
        { id: 'i-9', menuItemId: 'prod-7', name: 'Crepa Nutella & Frutos Rojos', price: 120.0, quantity: 2 },
        { id: 'i-10', menuItemId: 'prod-8', name: 'Latte', price: 75.0, quantity: 2, selectedOption: 'Vainilla' },
        { id: 'i-11', menuItemId: 'prod-10', name: 'Limonada Natural', price: 50.0, quantity: 2 }
      ]
    }
  },
  {
    id: 'M05',
    number: 5,
    capacity: 6,
    guests: 5,
    waiterId: 'u-4',
    waiterName: 'Sarai Luna',
    status: 'En Consumo',
    hasAlert: false,
    currentOrder: {
      id: 'ord-105',
      folio: 1038,
      tableId: 'M05',
      waiterId: 'u-4',
      waiterName: 'Sarai Luna',
      guestsCount: 5,
      createdAt: '14:00',
      timeElapsedMinutes: 32,
      status: 'Lista',
      items: [
        { id: 'i-12', menuItemId: 'prod-1', name: 'Grilled Cheese Artesanal', price: 110.0, quantity: 3 },
        { id: 'i-13', menuItemId: 'prod-9', name: 'Frappé', price: 85.0, quantity: 3, selectedOption: 'Moka' }
      ]
    }
  },
  {
    id: 'M06',
    number: 6,
    capacity: 2,
    guests: 2,
    waiterId: 'u-1',
    waiterName: 'David Huerta',
    status: 'En Consumo',
    hasAlert: false,
    currentOrder: {
      id: 'ord-106',
      folio: 1039,
      tableId: 'M06',
      waiterId: 'u-1',
      waiterName: 'David Huerta',
      guestsCount: 2,
      createdAt: '14:18',
      timeElapsedMinutes: 15,
      status: 'Lista',
      items: [
        { id: 'i-14', menuItemId: 'prod-11', name: 'Cold Brew', price: 70.0, quantity: 2, selectedOption: 'Natural' },
        { id: 'i-15', menuItemId: 'prod-17', name: 'Rol de Canela Glaseado', price: 60.0, quantity: 1 }
      ]
    }
  },
  {
    id: 'M07',
    number: 7,
    capacity: 4,
    guests: 4,
    waiterId: 'u-5',
    waiterName: 'Melissa Huerta',
    status: 'Atendido',
    hasAlert: false,
    alertType: undefined,
    currentOrder: {
      id: 'ord-107',
      folio: 1040,
      tableId: 'M07',
      waiterId: 'u-5',
      waiterName: 'Melissa Huerta',
      guestsCount: 4,
      createdAt: '14:26',
      timeElapsedMinutes: 7,
      status: 'Enviada',
      items: [
        { id: 'i-16', menuItemId: 'prod-22', name: 'Omelette Suizo', price: 115.0, quantity: 2 },
        { id: 'i-17', menuItemId: 'prod-13', name: 'Cappuccino Italiano', price: 75.0, quantity: 2 }
      ]
    }
  },
  {
    id: 'M08',
    number: 8,
    capacity: 4,
    guests: 0,
    waiterId: 'u-3',
    waiterName: 'Santiago Martinez',
    status: 'Reservada',
    hasAlert: false,
  },
  {
    id: 'M09',
    number: 9,
    capacity: 8,
    guests: 6,
    waiterId: 'u-4',
    waiterName: 'Sarai Luna',
    status: 'En Preparación',
    hasAlert: false,
    currentOrder: {
      id: 'ord-109',
      folio: 1041,
      tableId: 'M09',
      waiterId: 'u-4',
      waiterName: 'Sarai Luna',
      guestsCount: 6,
      createdAt: '14:29',
      timeElapsedMinutes: 4,
      status: 'En preparación',
      items: [
        { id: 'i-18', menuItemId: 'prod-3', name: 'Hamburguesa Clásica', price: 165.0, quantity: 4 },
        { id: 'i-19', menuItemId: 'prod-5', name: 'Papas Gajo', price: 95.0, quantity: 3 },
        { id: 'i-20', menuItemId: 'prod-28', name: 'Soda Italiana Maracuyá', price: 65.0, quantity: 4 }
      ]
    }
  }
];

export const INITIAL_KITCHEN_TICKETS: KitchenTicket[] = [
  {
    id: 'k-1',
    orderFolio: 1036,
    tableId: 'M02',
    waiterName: 'Gael Ortiz',
    createdAt: '14:22',
    elapsedMinutes: 11,
    status: 'En preparación',
    allergies: ['ALERGIA: sin lácteos'],
    items: [
      { name: 'Chilaquiles Rojos con Pollo', quantity: 2, notes: 'Sin cebolla, salsa bien caliente', completed: false },
      { name: 'Americano Especial', quantity: 2, completed: true }
    ]
  },
  {
    id: 'k-2',
    orderFolio: 1041,
    tableId: 'M09',
    waiterName: 'Sarai Luna',
    createdAt: '14:29',
    elapsedMinutes: 4,
    status: 'Nuevas',
    allergies: ['ALERGIA: frutos secos'],
    items: [
      { name: 'Hamburguesa Clásica', quantity: 4, notes: '2 término medio, 2 bien cocidas', completed: false },
      { name: 'Papas Gajo', quantity: 3, notes: 'Extra crujientes', completed: false },
      { name: 'Soda Italiana Maracuyá', quantity: 4, completed: false }
    ]
  },
  {
    id: 'k-3',
    orderFolio: 1038,
    tableId: 'M05',
    waiterName: 'Sarai Luna',
    createdAt: '14:00',
    elapsedMinutes: 32,
    status: 'Listas',
    allergies: [],
    items: [
      { name: 'Grilled Cheese Artesanal', quantity: 3, completed: true },
      { name: 'Frappé Moka', quantity: 3, completed: true }
    ]
  }
];

export const INITIAL_CASH_CLOSINGS: CashClosingRecord[] = [
  {
    id: 'c-101',
    folio: 'CORTE-2026-1105',
    date: '05/11/2026 · 22:30',
    responsible: 'Dante M. (Administrador)',
    totalSales: 16840.00,
    cashAmount: 6420.00,
    cardAmount: 10420.00,
    difference: 0.00,
    status: 'Completado',
    ticketsCount: 42
  },
  {
    id: 'c-102',
    folio: 'CORTE-2026-1104',
    date: '04/11/2026 · 22:15',
    responsible: 'Dante M. (Administrador)',
    totalSales: 19350.00,
    cashAmount: 7850.00,
    cardAmount: 11500.00,
    difference: -50.00,
    status: 'Con diferencia',
    ticketsCount: 51
  },
  {
    id: 'c-103',
    folio: 'CORTE-2026-1103',
    date: '03/11/2026 · 22:20',
    responsible: 'Dante M. (Administrador)',
    totalSales: 14210.00,
    cashAmount: 5100.00,
    cardAmount: 9110.00,
    difference: 0.00,
    status: 'Completado',
    ticketsCount: 36
  },
  {
    id: 'c-104',
    folio: 'CORTE-2026-1102',
    date: '02/11/2026 · 22:40',
    responsible: 'Dante M. (Administrador)',
    totalSales: 21400.00,
    cashAmount: 8900.00,
    cardAmount: 12500.00,
    difference: 0.00,
    status: 'Completado',
    ticketsCount: 58
  }
];
