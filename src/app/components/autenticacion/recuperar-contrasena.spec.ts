import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { RecuperarContrasena } from './recuperar-contrasena';

// "Forgot your password?" (US04): email -> code -> new password -> done (the tests run in English)
describe('Forgot password page', () => {
  const api = environment.apiUrl;

  function render() {
    TestBed.configureTestingModule({
      imports: [RecuperarContrasena],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(RecuperarContrasena);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const inputs = () => [...el.querySelectorAll('input')] as HTMLInputElement[];
    const type = (input: HTMLInputElement, value: string) => {
      input.value = value;
      input.dispatchEvent(new Event('input'));
      input.dispatchEvent(new Event('blur'));
      fixture.detectChanges();
    };
    const submit = () => {
      (el.querySelector('button[type=submit]') as HTMLButtonElement).click();
      fixture.detectChanges();
    };
    return { fixture, el, inputs, type, submit, http: TestBed.inject(HttpTestingController) };
  }

  // Step 2: the email ana@walletix.pe was sent
  function toCodeStep() {
    const r = render();
    r.type(r.inputs()[0], 'ana@walletix.pe');
    r.submit();
    const req = r.http.expectOne(`${api}/recuperar-contrasena`);
    expect(req.request.body).toEqual({ correo: 'ana@walletix.pe' });
    req.flush('If the email is registered, we sent you a 6-digit code.');
    r.fixture.detectChanges();
    return r;
  }

  // Step 3: the code 482915 was verified
  function toPasswordStep() {
    const r = toCodeStep();
    r.type(r.inputs()[0], '482915');
    r.submit();
    const req = r.http.expectOne(`${api}/recuperar-contrasena/verificar`);
    expect(req.request.body).toEqual({ correo: 'ana@walletix.pe', codigo: '482915' });
    req.flush('Correct code');
    r.fixture.detectChanges();
    return r;
  }

  it('does not call the API with an invalid email', () => {
    const { inputs, type, submit, http } = render();
    type(inputs()[0], 'not-an-email');
    submit();
    http.expectNone(`${api}/recuperar-contrasena`);
  });

  it('after sending the email it asks ONLY for the code, not the new password yet', () => {
    const { el, inputs } = toCodeStep();
    expect(el.textContent).toContain('Enter the 6-digit code sent to ana@walletix.pe');
    expect(el.textContent).toContain('we sent you a 6-digit code');
    expect(inputs().length).toBe(1);
    expect(el.querySelector('input[type=password]')).toBeNull();
  });

  it('checks the code format before calling the API', () => {
    const { el, inputs, type, submit, http } = toCodeStep();
    type(inputs()[0], '12ab');
    submit();
    expect(el.textContent).toContain('The code has 6 digits');
    http.expectNone(`${api}/recuperar-contrasena/verificar`);
  });

  it('a wrong code shows the error of the API and stays on the code step', () => {
    const { fixture, el, inputs, type, submit, http } = toCodeStep();
    type(inputs()[0], '000000');
    submit();
    http
      .expectOne(`${api}/recuperar-contrasena/verificar`)
      .flush('The code is incorrect', { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();
    expect(el.querySelector('.api-error')?.textContent).toContain('The code is incorrect');
    expect(el.querySelector('input[type=password]')).toBeNull();
  });

  it('only after a valid code it asks for the new password', () => {
    const { el, inputs } = toPasswordStep();
    expect(el.textContent).toContain('Code verified');
    expect(inputs().length).toBe(2);
    expect(inputs().every((i) => i.type === 'password')).toBe(true);
  });

  it('checks that both passwords match before calling the API', () => {
    const { el, inputs, type, submit, http } = toPasswordStep();
    type(inputs()[0], 'NuevaClave456');
    type(inputs()[1], 'OtraClave');
    submit();
    expect(el.textContent).toContain('The passwords do not match');
    http.expectNone(`${api}/recuperar-contrasena/confirmar`);
  });

  it('changes the password with the verified code and shows the way back to sign in', () => {
    const { fixture, el, inputs, type, submit, http } = toPasswordStep();
    type(inputs()[0], 'NuevaClave456');
    type(inputs()[1], 'NuevaClave456');
    submit();
    const req = http.expectOne(`${api}/recuperar-contrasena/confirmar`);
    expect(req.request.body).toEqual({ correo: 'ana@walletix.pe', codigo: '482915', contrasenaNueva: 'NuevaClave456' });
    req.flush('Your password was reset');
    fixture.detectChanges();
    expect(el.textContent).toContain('Your password was changed');
    expect(el.querySelector('a[href="/login"]')).not.toBeNull();
  });

  it('if the code expired meanwhile, it goes back to the code step with the error', () => {
    const { fixture, el, inputs, type, submit, http } = toPasswordStep();
    type(inputs()[0], 'NuevaClave456');
    type(inputs()[1], 'NuevaClave456');
    submit();
    http
      .expectOne(`${api}/recuperar-contrasena/confirmar`)
      .flush('The code is not valid or has expired', { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();
    expect(el.querySelector('.api-error')?.textContent).toContain('has expired');
    expect(inputs().length).toBe(1);
    expect(el.querySelector('input[type=password]')).toBeNull();
  });
});
