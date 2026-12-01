// Administration page (only ADMIN): pure logic, without Angular, so it is easy to test.
import { Usuario } from '../models/usuario';

export type Rol = 'ADMIN' | 'USUARIO';

// GET /roles answers one row per role of each user; a dropped role has estadoRol = 0
export interface FilaRol {
  idRol: number;
  rol: string;
  idUsuario: number;
  estadoRol: number;
}

export interface UsuarioAdmin extends Usuario {
  role: Rol;
}

// Joins the active users with their active role. The API leaves each user with a single role,
// so a user with an active ADMIN row is ADMIN and everyone else is USUARIO. Sorted by name.
export function conRoles(users: Usuario[], roles: FilaRol[]): UsuarioAdmin[] {
  const admins = new Set(
    roles.filter((r) => r.estadoRol === 1 && r.rol?.toUpperCase() === 'ADMIN').map((r) => r.idUsuario),
  );
  return users
    .filter((u) => (u.estadoUsuario ?? 1) === 1)
    .map((u): UsuarioAdmin => ({ ...u, role: admins.has(u.idUsuario) ? 'ADMIN' : 'USUARIO' }))
    .sort((a, b) => a.nombreUsuario.localeCompare(b.nombreUsuario, 'es'));
}

// Search by name, email or phone, without caring about accents or capital letters ("lucia" finds "Lucía")
export function coincideUsuario(user: UsuarioAdmin, query: string): boolean {
  const q = normalize(query);
  if (!q) return true;
  return [user.nombreUsuario, user.correoUsuario, String(user.telefonoUsuario ?? '')].some((value) =>
    normalize(value).includes(q),
  );
}

export function contarAdmins(users: UsuarioAdmin[]): number {
  return users.filter((u) => u.role === 'ADMIN').length;
}

function normalize(text: string): string {
  return (text ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}
