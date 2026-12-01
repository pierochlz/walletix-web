import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AutenticacionService } from '../services/autenticacion.service';
import { IdiomaService } from '../services/idioma.service';

// Runs before every HTTP request:
// 1. Adds "Authorization: Bearer <token>" when calling our API
// 2. Adds "Accept-Language" with the language chosen in the app
// 3. If the API answers 401 (token expired or invalid), closes the session (except a wrong password at /login)
export const tokenInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AutenticacionService);
  const i18n = inject(IdiomaService);

  // The token is only sent to our API, never to third-party services
  if (!req.url.startsWith(environment.apiUrl)) {
    return next(req);
  }

  const headers: Record<string, string> = { 'Accept-Language': i18n.locale() };
  const token = auth.token();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  return next(req.clone({ setHeaders: headers })).pipe(
    catchError((error: HttpErrorResponse) => {
      // A 401 from /login is a wrong password (e.g. when the password is asked again before
      // deleting the account), not an expired session: the user stays signed in
      if (error.status === 401 && token && !req.url.endsWith('/login')) {
        auth.logout();
      }
      return throwError(() => error);
    }),
  );
};
