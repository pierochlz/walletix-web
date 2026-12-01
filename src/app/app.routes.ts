import { Routes } from '@angular/router';
import { administradorGuard, autenticacionGuard, invitadoGuard } from './guards/autenticacion.guard';
import { Administracion } from './components/administracion/administracion';
import { RecuperarContrasena } from './components/autenticacion/recuperar-contrasena';
import { IniciarSesion } from './components/autenticacion/iniciar-sesion';
import { Registro } from './components/autenticacion/registro';
import { Panel } from './components/panel/panel';
import { Menu } from './components/menu/menu';
import { Desafios } from './components/desafios/desafios';
import { Aprender } from './components/aprender/aprender';
import { Leccion } from './components/aprender/leccion';
import { Notificaciones } from './components/notificaciones/notificaciones';
import { Perfil } from './components/perfil/perfil';
import { Presupuestos } from './components/presupuestos/presupuestos';
import {
  Categorias,
  Gastos,
  MetasAhorro,
  Ingresos,
  Comercios,
} from './components/recursos/recursos';
import { Terminos } from './components/terminos/terminos';

export const routes: Routes = [
  // Public pages
  { path: 'login', component: IniciarSesion, canActivate: [invitadoGuard], title: 'Walletix | Login' },
  { path: 'register', component: Registro, canActivate: [invitadoGuard], title: 'Walletix | Register' },
  {
    path: 'forgot-password',
    component: RecuperarContrasena,
    canActivate: [invitadoGuard],
    title: 'Walletix | Forgot password',
  },
  { path: 'terms', component: Terminos, title: 'Walletix | Terms' },

  // Private pages: they need a session (authGuard) and share the Menu (toolbar + menu)
  {
    path: '',
    component: Menu,
    canActivate: [autenticacionGuard],
    children: [
      { path: 'dashboard', component: Panel, title: 'Walletix | Dashboard' },
      { path: 'expenses', component: Gastos, title: 'Walletix | Expenses' },
      { path: 'incomes', component: Ingresos, title: 'Walletix | Incomes' },
      { path: 'budgets', component: Presupuestos, title: 'Walletix | Budgets' },
      { path: 'goals', component: MetasAhorro, title: 'Walletix | Savings goals' },
      { path: 'challenges', component: Desafios, title: 'Walletix | Challenges' },
      { path: 'learn', component: Aprender, title: 'Walletix | Learn' },
      { path: 'learn/:id', component: Leccion, title: 'Walletix | Lesson' },
      { path: 'categories', component: Categorias, title: 'Walletix | Categories' },
      { path: 'merchants', component: Comercios, title: 'Walletix | Merchants' },
      { path: 'profile', component: Perfil, title: 'Walletix | Profile' },
      { path: 'notifications', component: Notificaciones, title: 'Walletix | Notifications' },
      // Only ADMIN (adminGuard); the API also protects every call of this page
      { path: 'admin', component: Administracion, canActivate: [administradorGuard], title: 'Walletix | Admin' },
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
    ],
  },
  { path: '**', redirectTo: '' },
];
