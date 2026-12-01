import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../environments/environment';
import { tokenInterceptor } from './token.interceptor';
import { AutenticacionService } from '../services/autenticacion.service';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let auth: AutenticacionService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'login', children: [] }]), // logout() navigates to /login
        provideHttpClient(withInterceptors([tokenInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AutenticacionService);
  });

  afterEach(() => httpMock.verify());

  it('adds the Bearer token to requests to the Walletix API', () => {
    auth.token.set('abc.def.ghi');
    http.get(`${environment.apiUrl}/gastos`).subscribe();
    const request = httpMock.expectOne(`${environment.apiUrl}/gastos`);
    expect(request.request.headers.get('Authorization')).toBe('Bearer abc.def.ghi');
    request.flush([]);
  });

  it('never sends the token to third-party services', () => {
    auth.token.set('abc.def.ghi');
    http.get(environment.exchangeRatesUrl).subscribe();
    const request = httpMock.expectOne(environment.exchangeRatesUrl);
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({});
  });

  it('an expired session (401) closes the session', () => {
    auth.token.set('abc.def.ghi');
    http.get(`${environment.apiUrl}/gastos`).subscribe({ error: () => {} });
    httpMock.expectOne(`${environment.apiUrl}/gastos`).flush('', { status: 401, statusText: 'Unauthorized' });
    expect(auth.isLoggedIn()).toBe(false);
  });

  it('a wrong password at /login (401) does NOT close the session', () => {
    auth.token.set('abc.def.ghi');
    http.post(`${environment.apiUrl}/login`, {}).subscribe({ error: () => {} });
    httpMock.expectOne(`${environment.apiUrl}/login`).flush('Correo o contraseña incorrectos', { status: 401, statusText: 'Unauthorized' });
    expect(auth.isLoggedIn()).toBe(true);
  });
});
