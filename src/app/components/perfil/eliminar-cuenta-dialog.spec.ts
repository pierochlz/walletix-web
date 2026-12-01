import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { EliminarCuentaDialog } from './eliminar-cuenta-dialog';

// "Delete my account" (the tests run in English, so the word to type is DELETE)
describe('Delete my account dialog', () => {
  const api = environment.apiUrl;
  let closed: unknown;

  function render() {
    closed = undefined;
    TestBed.configureTestingModule({
      imports: [EliminarCuentaDialog],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MAT_DIALOG_DATA, useValue: { idUsuario: 7, correo: 'ana@walletix.pe' } },
        { provide: MatDialogRef, useValue: { close: (value: unknown) => (closed = value) } },
      ],
    });
    const fixture = TestBed.createComponent(EliminarCuentaDialog);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const [password, word] = [...el.querySelectorAll('input')] as HTMLInputElement[];
    const type = (input: HTMLInputElement, value: string) => {
      input.value = value;
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };
    const submit = () => el.querySelector('button[type=submit]') as HTMLButtonElement;
    return { fixture, el, password, word, type, submit, http: TestBed.inject(HttpTestingController) };
  }

  it('says what will happen, with the email of the account', () => {
    const { el } = render();
    expect(el.textContent).toContain('You will no longer be able to sign in with ana@walletix.pe');
    expect(el.textContent).toContain('Type DELETE to confirm');
  });

  it('the button only turns on with the password and the exact word', () => {
    const { password, word, type, submit } = render();
    expect(submit().disabled).toBe(true);
    type(password, 'Secreta123');
    expect(submit().disabled).toBe(true);
    type(word, 'delet');
    expect(submit().disabled).toBe(true);
    type(word, 'delete'); // capital letters do not matter
    expect(submit().disabled).toBe(false);
  });

  it('checks the password first and then deletes the account', () => {
    const { fixture, password, word, type, submit, http } = render();
    type(password, 'Secreta123');
    type(word, 'DELETE');
    submit().click();
    const login = http.expectOne(`${api}/login`);
    expect(login.request.body).toEqual({ correo: 'ana@walletix.pe', contrasena: 'Secreta123' });
    login.flush({ token: 'x.y.z' });
    const del = http.expectOne(`${api}/usuarios/7`);
    expect(del.request.method).toBe('DELETE');
    del.flush('Usuario eliminado correctamente');
    fixture.detectChanges();
    expect(closed).toBe(true);
  });

  it('a wrong password does not delete anything', () => {
    const { fixture, el, password, word, type, submit, http } = render();
    type(password, 'mala');
    type(word, 'DELETE');
    submit().click();
    http.expectOne(`${api}/login`).flush('Correo o contraseña incorrectos', { status: 401, statusText: 'Unauthorized' });
    http.expectNone(`${api}/usuarios/7`);
    fixture.detectChanges();
    expect(el.querySelector('[role=alert]')?.textContent).toContain('The password is not correct');
    expect(closed).toBeUndefined();
  });

  it('shows the reason when the API refuses (for example, the only ADMIN)', () => {
    const { fixture, el, password, word, type, submit, http } = render();
    type(password, 'Secreta123');
    type(word, 'DELETE');
    submit().click();
    http.expectOne(`${api}/login`).flush({ token: 'x.y.z' });
    http.expectOne(`${api}/usuarios/7`).flush('No se puede eliminar al único administrador', { status: 409, statusText: 'Conflict' });
    fixture.detectChanges();
    expect(el.querySelector('[role=alert]')?.textContent).toContain('No se puede eliminar al único administrador');
    expect(closed).toBeUndefined();
  });
});
