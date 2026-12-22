import { ActiveView, UserRole } from '../types';

export const ROUTES = {
  LOGIN: '/login',
  RECUPERAR_PASSWORD: '/recuperar-password',
  MESAS: '/mesas',
  COMANDERO: '/comandero',
  COCINA: '/cocina',
  ADMIN_CAJA: '/admin/caja',
  ADMIN_TICKETS: '/admin/tickets',
  ADMIN_ACTIVIDAD: '/admin/actividad',
  ADMIN_MENU: '/admin/menu',
  ADMIN_DESCUENTOS: '/admin/descuentos',
  ADMIN_USUARIOS: '/admin/usuarios',
  ADMIN_MESAS: '/admin/mesas',
  ADMIN_BOTONES: '/admin/botones',
  ADMIN_ESTADISTICAS: '/admin/estadisticas',
} as const;

export const VIEW_TO_PATH: Record<ActiveView, string> = {
  'login': ROUTES.LOGIN,
  'recuperar-password': ROUTES.RECUPERAR_PASSWORD,
  'mapa-mesas': ROUTES.MESAS,
  'comandero': ROUTES.COMANDERO,
  'cocina': ROUTES.COCINA,
  'caja': ROUTES.ADMIN_CAJA,
  'revision-tickets': ROUTES.ADMIN_TICKETS,
  'actividad': ROUTES.ADMIN_ACTIVIDAD,
  'config-menu': ROUTES.ADMIN_MENU,
  'config-descuentos': ROUTES.ADMIN_DESCUENTOS,
  'config-usuarios': ROUTES.ADMIN_USUARIOS,
  'config-mesas': ROUTES.ADMIN_MESAS,
  'botones-aviso': ROUTES.ADMIN_BOTONES,
  'estadisticas': ROUTES.ADMIN_ESTADISTICAS,
};

export const PATH_TO_VIEW: Record<string, ActiveView> = Object.fromEntries(
  Object.entries(VIEW_TO_PATH).map(([view, path]) => [path, view as ActiveView]),
);

export const DEFAULT_ROUTE_BY_ROLE: Record<UserRole, string> = {
  Administrador: ROUTES.ADMIN_CAJA,
  Cocinero: ROUTES.COCINA,
  Mesero: ROUTES.MESAS,
  Cajero: ROUTES.MESAS,
};

export const DEFAULT_VIEW_BY_ROLE: Record<UserRole, ActiveView> = {
  Administrador: 'caja',
  Cocinero: 'cocina',
  Mesero: 'mapa-mesas',
  Cajero: 'mapa-mesas',
};
