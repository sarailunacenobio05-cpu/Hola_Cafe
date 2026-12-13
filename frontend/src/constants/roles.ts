import { UserRole } from '../types';

export const USER_ROLES = {
  ADMIN: 'Administrador' as UserRole,
  MESERO: 'Mesero' as UserRole,
  COCINERO: 'Cocinero' as UserRole,
  CAJERO: 'Cajero' as UserRole,
} as const;

export const BACKEND_ROLES = {
  ADMIN: 'ROLE_ADMINISTRADOR',
  COCINERO: 'ROLE_COCINERO',
  MESERO: 'ROLE_MESERO',
} as const;

export const UI_ROLE_TO_ID: Record<string, number> = {
  Administrador: 1,
  Mesero: 2,
  Cocinero: 3,
};

export function mapBackendRoleToUI(rol?: string): UserRole {
  if (rol === BACKEND_ROLES.ADMIN || rol === 'Administrador') return 'Administrador';
  if (rol === BACKEND_ROLES.COCINERO || rol === 'Cocinero') return 'Cocinero';
  return 'Mesero';
}
