import { User, UserRole } from '../types';
import { DEFAULT_ROUTE_BY_ROLE, mapBackendRoleToUI, UI_ROLE_TO_ID } from '../constants';

export interface UsuarioApiDTO {
  id: string;
  nombre: string;
  correo: string;
  rol: string;
  estado: string;
  avatarUrl?: string;
  metodoAcceso?: string;
  fechaRegistro?: string;
}

export interface RegistroUsuarioPayload {
  nombre: string;
  correo: string;
  password: string;
  rolId: number;
}

export interface ActualizarUsuarioPayload {
  nombre: string;
  correo: string;
  rolId: number;
  password?: string;
}

export class Usuario implements User {
  id: string;
  name: string;
  initials: string;
  username: string;
  role: UserRole;
  shift: 'Turno matutino' | 'Turno vespertino' | 'Turno completo';
  lastAccess: string;
  status: 'ACTIVO' | 'BAJA';
  avatar?: string;
  authMethod?: 'Google' | 'Correo';
  registeredAt?: string;

  constructor(data: User) {
    this.id = data.id;
    this.name = data.name;
    this.initials = data.initials;
    this.username = data.username;
    this.role = data.role;
    this.shift = data.shift;
    this.lastAccess = data.lastAccess;
    this.status = data.status;
    this.avatar = data.avatar;
    this.authMethod = data.authMethod;
    this.registeredAt = data.registeredAt;
  }

  static computeInitials(name: string): string {
    return (
      (name || '')
        .trim()
        .split(/\s+/)
        .map((n) => n[0])
        .join('')
        .substring(0, 2)
        .toUpperCase() || 'HC'
    );
  }

  static fromJson(dto: UsuarioApiDTO): Usuario {
    return new Usuario({
      id: dto.id,
      name: dto.nombre,
      initials: Usuario.computeInitials(dto.nombre),
      username: dto.correo,
      role: mapBackendRoleToUI(dto.rol),
      shift: 'Turno completo',
      lastAccess: 'En línea',
      status: dto.estado === 'ACTIVO' ? 'ACTIVO' : 'BAJA',
      avatar: dto.avatarUrl || '/img/admin-avatar.jpg',
      authMethod: dto.metodoAcceso?.toUpperCase() === 'GOOGLE' ? 'Google' : 'Correo',
      registeredAt: dto.fechaRegistro || '—',
    });
  }

  static toRegistroPayload(data: Partial<User> & { password?: string }): RegistroUsuarioPayload {
    const roleKey = data.role || 'Mesero';
    return {
      nombre: (data.name || '').trim(),
      correo: (data.username || '').trim(),
      password: data.password || '',
      rolId: UI_ROLE_TO_ID[roleKey] ?? 2,
    };
  }

  static toActualizacionPayload(
    data: Partial<User> & { password?: string },
  ): ActualizarUsuarioPayload {
    const roleKey = data.role || 'Mesero';
    const payload: ActualizarUsuarioPayload = {
      nombre: (data.name || '').trim(),
      correo: (data.username || '').trim().toLowerCase(),
      rolId: UI_ROLE_TO_ID[roleKey] ?? 2,
    };
    if (data.password && data.password.trim()) {
      payload.password = data.password.trim();
    }
    return payload;
  }

  static roleToId(role: UserRole): number {
    return UI_ROLE_TO_ID[role] ?? 2;
  }

  isAdmin(): boolean {
    return this.role === 'Administrador';
  }

  isMesero(): boolean {
    return this.role === 'Mesero';
  }

  isCocinero(): boolean {
    return this.role === 'Cocinero';
  }

  isActive(): boolean {
    return this.status === 'ACTIVO';
  }

  getDefaultRoute(): string {
    return DEFAULT_ROUTE_BY_ROLE[this.role] || '/mesas';
  }
}
