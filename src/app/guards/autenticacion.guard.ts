import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AutenticacionService } from '../services/autenticacion.service';

// Protects the private pages: without a session it sends you to /login
export const autenticacionGuard: CanActivateFn = () => {
  const auth = inject(AutenticacionService);
  return auth.isLoggedIn() ? true : inject(Router).createUrlTree(['/login']);
};

// The administration page is only for ADMIN: a USUARIO who types /admin goes back to the dashboard
// (the API also answers 403 to the calls of that page, this only avoids showing an empty page)
export const administradorGuard: CanActivateFn = () => {
  const auth = inject(AutenticacionService);
  if (!auth.isLoggedIn()) return inject(Router).createUrlTree(['/login']);
  return auth.isAdmin() ? true : inject(Router).createUrlTree(['/dashboard']);
};

// The login and register pages are for visitors: with a session it sends you to the dashboard
export const invitadoGuard: CanActivateFn = () => {
  const auth = inject(AutenticacionService);
  return auth.isLoggedIn() ? inject(Router).createUrlTree(['/dashboard']) : true;
};
