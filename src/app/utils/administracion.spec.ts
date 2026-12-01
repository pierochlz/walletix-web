import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, RouterStateSnapshot, UrlTree } from '@angular/router';
import { UsuarioAdmin, contarAdmins, coincideUsuario, FilaRol, conRoles } from './administracion';
import { administradorGuard } from '../guards/autenticacion.guard';
import { AutenticacionService } from '../services/autenticacion.service';
import { Usuario } from '../models/usuario';

const user = (id: number, nombre: string, extra: Partial<Usuario> = {}): Usuario =>
  ({ idUsuario: id, nombreUsuario: nombre, correoUsuario: `${id}@walletix.pe`, telefonoUsuario: 900000000 + id, estadoUsuario: 1, ...extra }) as Usuario;
const role = (idUsuario: number, rol: string, estadoRol = 1): FilaRol => ({ idRol: idUsuario * 10, rol, idUsuario, estadoRol });

describe('Administration: users and roles', () => {
  it('a user with an active ADMIN role is ADMIN; a dropped ADMIN role does not count', () => {
    const list = conRoles(
      [user(1, 'Zoe'), user(2, 'Ana'), user(3, 'Luis')],
      [role(1, 'ADMIN'), role(2, 'USUARIO'), role(3, 'ADMIN', 0), role(3, 'USUARIO')],
    );
    expect(list.map((u) => `${u.nombreUsuario}:${u.role}`)).toEqual(['Ana:USUARIO', 'Luis:USUARIO', 'Zoe:ADMIN']);
    expect(contarAdmins(list)).toBe(1);
  });

  it('deleted users (estado 0) are not listed', () => {
    const list = conRoles([user(1, 'Ana'), user(2, 'Beto', { estadoUsuario: 0 })], []);
    expect(list.map((u) => u.nombreUsuario)).toEqual(['Ana']);
  });

  it('the search ignores accents and capital letters and also finds by email or phone', () => {
    const lucia = { ...user(5, 'Lucía Ramos'), role: 'USUARIO' } as UsuarioAdmin;
    expect(coincideUsuario(lucia, 'lucia')).toBe(true);
    expect(coincideUsuario(lucia, 'RAMOS')).toBe(true);
    expect(coincideUsuario(lucia, '5@walletix')).toBe(true);
    expect(coincideUsuario(lucia, '900000005')).toBe(true);
    expect(coincideUsuario(lucia, 'mario')).toBe(false);
    expect(coincideUsuario(lucia, '  ')).toBe(true);
  });
});

describe('Administration page guard', () => {
  const runGuard = () =>
    TestBed.runInInjectionContext(() => administradorGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot));
  const fakeToken = (roles: string) => `x.${btoa(JSON.stringify({ sub: 'a@b.com', roles })).replace(/=+$/, '')}.signature`;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient()] });
  });

  it('a visitor without session is sent to /login', () => {
    expect(String(runGuard() as UrlTree)).toBe('/login');
  });

  it('a USUARIO who types /admin is sent back to the dashboard', () => {
    TestBed.inject(AutenticacionService).token.set(fakeToken('USUARIO'));
    expect(String(runGuard() as UrlTree)).toBe('/dashboard');
  });

  it('an ADMIN can enter', () => {
    TestBed.inject(AutenticacionService).token.set(fakeToken('ADMIN'));
    expect(runGuard()).toBe(true);
  });
});
