import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard } from './core/auth.guard';
import { AdminPage } from './pages/admin/admin';
import { ForgotPasswordPage } from './pages/auth/forgot-password';
import { LoginPage } from './pages/auth/login';
import { RegisterPage } from './pages/auth/register';
import { Dashboard } from './pages/dashboard/dashboard';
import { Layout } from './pages/layout/layout';
import { ChallengesPage } from './pages/challenges/challenges';
import { LearnPage } from './pages/learn/learn';
import { LessonPage } from './pages/learn/lesson';
import { NotificationsPage } from './pages/notifications/notifications';
import { Profile } from './pages/profile/profile';
import { BudgetsPage } from './pages/budgets/budgets';
import {
  CategoriesPage,
  ExpensesPage,
  GoalsPage,
  IncomesPage,
  MerchantsPage,
} from './pages/resources';
import { TermsPage } from './pages/terms';

export const routes: Routes = [
  // Public pages
  { path: 'login', component: LoginPage, canActivate: [guestGuard], title: 'Walletix | Login' },
  { path: 'register', component: RegisterPage, canActivate: [guestGuard], title: 'Walletix | Register' },
  {
    path: 'forgot-password',
    component: ForgotPasswordPage,
    canActivate: [guestGuard],
    title: 'Walletix | Forgot password',
  },
  { path: 'terms', component: TermsPage, title: 'Walletix | Terms' },

  // Private pages: they need a session (authGuard) and share the Layout (toolbar + menu)
  {
    path: '',
    component: Layout,
    canActivate: [authGuard],
    children: [
      { path: 'dashboard', component: Dashboard, title: 'Walletix | Dashboard' },
      { path: 'expenses', component: ExpensesPage, title: 'Walletix | Expenses' },
      { path: 'incomes', component: IncomesPage, title: 'Walletix | Incomes' },
      { path: 'budgets', component: BudgetsPage, title: 'Walletix | Budgets' },
      { path: 'goals', component: GoalsPage, title: 'Walletix | Savings goals' },
      { path: 'challenges', component: ChallengesPage, title: 'Walletix | Challenges' },
      { path: 'learn', component: LearnPage, title: 'Walletix | Learn' },
      { path: 'learn/:id', component: LessonPage, title: 'Walletix | Lesson' },
      { path: 'categories', component: CategoriesPage, title: 'Walletix | Categories' },
      { path: 'merchants', component: MerchantsPage, title: 'Walletix | Merchants' },
      { path: 'profile', component: Profile, title: 'Walletix | Profile' },
      { path: 'notifications', component: NotificationsPage, title: 'Walletix | Notifications' },
      // Only ADMIN (adminGuard); the API also protects every call of this page
      { path: 'admin', component: AdminPage, canActivate: [adminGuard], title: 'Walletix | Admin' },
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
    ],
  },
  { path: '**', redirectTo: '' },
];
