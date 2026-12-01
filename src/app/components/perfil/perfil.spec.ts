import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AutenticacionService } from '../../services/autenticacion.service';
import { Perfil } from './perfil';

// "Change password" form of the profile (the tests run in English, the default language)
describe('Profile: change password', () => {
  const api = environment.apiUrl;

  function render() {
    TestBed.configureTestingModule({
      imports: [Perfil],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    TestBed.inject(AutenticacionService).user.set({
      idUsuario: 7, nombreUsuario: 'Ana', correoUsuario: 'ana@walletix.pe', telefonoUsuario: 911222333,
      fechaNacimientoUsuario: '2003-05-14', segmentoUsuario: 'estudiante', saldoActualUsuario: 100, puntosGamificacionUsuario: 0,
    } as never);
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(Perfil);
    fixture.detectChanges();
    // Data of the statistics, challenges and preferences: empty
    http.match(() => true).forEach((req) =>
      req.request.url.includes('/retos/resumen') ? req.flush({ activos: [], historial: [], nivel: 1, xp: 0 })
        : req.request.url.includes('preferencias') ? req.flush({ alerta: true, logro: true, reto: true })
        : req.flush([]),
    );
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const form = [...el.querySelectorAll('form')].find((f) => f.querySelector('input[autocomplete="current-password"]'))!;
    const [current, next] = [...form.querySelectorAll('input')] as HTMLInputElement[];
    const type = (input: HTMLInputElement, value: string) => {
      input.value = value;
      input.dispatchEvent(new Event('input'));
    };
    const submit = () => {
      form.dispatchEvent(new Event('submit'));
      fixture.detectChanges();
    };
    const apiError = () => form.querySelector('.api-error')?.textContent?.trim() ?? null;
    return { fixture, http, current, next, type, submit, apiError };
  }

  it('the message of a wrong current password disappears on the next attempt', () => {
    const { fixture, http, current, next, type, submit, apiError } = render();
    type(current, '000000');
    type(next, 'Nueva123');
    submit();
    http.expectOne(`${api}/usuarios/contrasena`).flush('La contraseña actual es incorrecta', { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();
    expect(apiError()).toContain('incorrecta');
    // Next attempt with a new password that is too short: no request, and the old API message is gone
    type(current, '123456');
    type(next, '123');
    submit();
    http.expectNone(`${api}/usuarios/contrasena`);
    expect(apiError()).toBeNull();
  });

  it('a double click sends only one request', () => {
    const { http, current, next, type, submit } = render();
    type(current, '123456');
    type(next, 'Nueva123');
    submit();
    submit(); // second click while the first one is still waiting
    expect(http.match(`${api}/usuarios/contrasena`).length).toBe(1);
  });
});
