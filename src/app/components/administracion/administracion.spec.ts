import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AutenticacionService } from '../../services/autenticacion.service';
import { Administracion } from './administracion';

// Administration page (the tests run in English, the default language)
describe('Administration page', () => {
  const api = environment.apiUrl;
  const users = [
    { idUsuario: 1, nombreUsuario: 'Admin Walletix', correoUsuario: 'admin@walletix.pe', telefonoUsuario: 900000001, segmentoUsuario: 'trabajador', saldoActualUsuario: 0, puntosGamificacionUsuario: 0, estadoUsuario: 1 },
    { idUsuario: 2, nombreUsuario: 'Lucía Ramos', correoUsuario: 'lucia@walletix.pe', telefonoUsuario: 911222333, segmentoUsuario: 'estudiante', saldoActualUsuario: 1500, puntosGamificacionUsuario: 40, estadoUsuario: 1 },
  ];
  const roles = [
    { idRol: 1, rol: 'ADMIN', idUsuario: 1, estadoRol: 1 },
    { idRol: 2, rol: 'USUARIO', idUsuario: 2, estadoRol: 1 },
  ];

  function render() {
    TestBed.configureTestingModule({
      imports: [Administracion],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    TestBed.inject(AutenticacionService).user.set({ idUsuario: 1, nombreUsuario: 'Admin Walletix' } as never);
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(Administracion);
    fixture.detectChanges();
    http.expectOne(`${api}/usuarios`).flush(users);
    http.expectOne(`${api}/roles`).flush(roles);
    fixture.detectChanges();
    return { fixture, http, page: fixture.nativeElement as HTMLElement };
  }

  const row = (page: HTMLElement, name: string) =>
    [...page.querySelectorAll('tr.mat-mdc-row')].find((r) => r.textContent?.includes(name)) as HTMLElement;
  const confirmButton = () => document.querySelector('.cdk-overlay-container button.danger') as HTMLButtonElement;
  // The dialog answers (afterClosed) once its closing animation ends
  const closeAnimation = () => new Promise((resolve) => setTimeout(resolve, 400));

  afterEach(() => document.querySelectorAll('.cdk-overlay-container').forEach((c) => (c.innerHTML = '')));

  it('lists the users with their role and counts the administrators', () => {
    const { page } = render();
    expect(page.querySelectorAll('tr.mat-mdc-row').length).toBe(2);
    expect(row(page, 'Lucía Ramos').textContent).toContain('lucia@walletix.pe');
    expect(row(page, 'Lucía Ramos').querySelector('.role')?.textContent?.trim()).toBe('User');
    expect(row(page, 'Admin Walletix').querySelector('.role')?.textContent?.trim()).toBe('ADMIN');
    const kpis = [...page.querySelectorAll('.kpi-value')].map((k) => k.textContent?.trim());
    expect(kpis).toEqual(['2', '1']);
  });

  it('your own row has no buttons (you cannot lock yourself out)', () => {
    const { page } = render();
    const mine = row(page, 'Admin Walletix');
    expect(mine.querySelector('.you')).not.toBeNull();
    expect(mine.querySelectorAll('button').length).toBe(0);
    expect(mine.querySelector('.locked')).not.toBeNull();
    expect(row(page, 'Lucía Ramos').querySelectorAll('button').length).toBe(2);
  });

  it('deleting an account asks first and only calls the API after confirming', async () => {
    const { fixture, http, page } = render();
    (row(page, 'Lucía Ramos').querySelector('button.delete') as HTMLButtonElement).click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.querySelector('.cdk-overlay-container')?.textContent).toContain('Delete the account of Lucía Ramos?');
    http.expectNone(`${api}/usuarios/2`);
    confirmButton().click();
    await closeAnimation();
    const req = http.expectOne(`${api}/usuarios/2`);
    expect(req.request.method).toBe('DELETE');
    req.flush('Usuario eliminado correctamente');
    // The list is loaded again
    http.expectOne(`${api}/usuarios`).flush([users[0]]);
    http.expectOne(`${api}/roles`).flush(roles);
    fixture.detectChanges();
    expect(page.querySelectorAll('tr.mat-mdc-row').length).toBe(1);
  });

  it('making a user ADMIN sends only idUsuario and the new role', async () => {
    const { fixture, http, page } = render();
    (row(page, 'Lucía Ramos').querySelector('button:not(.delete)') as HTMLButtonElement).click();
    fixture.detectChanges();
    await fixture.whenStable();
    confirmButton().click();
    await closeAnimation();
    const req = http.expectOne(`${api}/roles/actualiza`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ idUsuario: 2, rol: 'ADMIN' });
  });

  it('the search finds by name without accents and says when nothing matches', () => {
    const { fixture, page } = render();
    const input = page.querySelector('input') as HTMLInputElement;
    input.value = 'lucia';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(page.querySelectorAll('tr.mat-mdc-row:not(:has(td.empty))').length).toBe(1);
    input.value = 'zzz';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(page.querySelector('td.empty')?.textContent).toContain('zzz');
  });
});
