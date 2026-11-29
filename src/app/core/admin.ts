// Administration page (only ADMIN): pure logic, without Angular, so it is easy to test.
import { User } from './models';

export type Role = 'ADMIN' | 'USUARIO';

// GET /roles answers one row per role of each user; a dropped role has estadoRol = 0
export interface RoleRow {
  idRol: number;
  rol: string;
  idUsuario: number;
  estadoRol: number;
}

export interface AdminUser extends User {
  role: Role;
}

// Joins the active users with their active role. The API leaves each user with a single role,
// so a user with an active ADMIN row is ADMIN and everyone else is USUARIO. Sorted by name.
export function withRoles(users: User[], roles: RoleRow[]): AdminUser[] {
  const admins = new Set(
    roles.filter((r) => r.estadoRol === 1 && r.rol?.toUpperCase() === 'ADMIN').map((r) => r.idUsuario),
  );
  return users
    .filter((u) => (u.estadoUsuario ?? 1) === 1)
    .map((u): AdminUser => ({ ...u, role: admins.has(u.idUsuario) ? 'ADMIN' : 'USUARIO' }))
    .sort((a, b) => a.nombreUsuario.localeCompare(b.nombreUsuario, 'es'));
}

// Search by name, email or phone, without caring about accents or capital letters ("lucia" finds "Lucía")
export function matchesUser(user: AdminUser, query: string): boolean {
  const q = normalize(query);
  if (!q) return true;
  return [user.nombreUsuario, user.correoUsuario, String(user.telefonoUsuario ?? '')].some((value) =>
    normalize(value).includes(q),
  );
}

export function countAdmins(users: AdminUser[]): number {
  return users.filter((u) => u.role === 'ADMIN').length;
}

function normalize(text: string): string {
  return (text ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}
