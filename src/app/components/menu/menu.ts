import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { Component, computed, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatMenuModule } from '@angular/material/menu';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { AutenticacionService } from '../../services/autenticacion.service';
import { NotificacionStore } from '../../services/notificacion.store';
import { TraducirPipe } from '../../i18n/traducir.pipe';
import { CatalogoStore } from '../../services/catalogo.store';
import { MenuIdioma } from '../compartido/menu-idioma';
import { MenuTema } from '../compartido/menu-tema';

// Frame of the private pages: toolbar, side menu (drawer on phones) and footer
@Component({
  selector: 'app-menu',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatToolbarModule,
    MatSidenavModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
    MatMenuModule,
    MatBadgeModule,
    MatTooltipModule,
    TraducirPipe,
    MenuIdioma,
    MenuTema,
  ],
  templateUrl: './menu.html',
  styleUrl: './menu.css',
})
export class Menu implements OnInit {
  readonly auth = inject(AutenticacionService);
  readonly notifications = inject(NotificacionStore);
  private lookups = inject(CatalogoStore);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  // true on phones and small tablets: the menu becomes a drawer that opens with the ☰ button
  readonly isHandset = toSignal(
    inject(BreakpointObserver)
      .observe([Breakpoints.XSmall, Breakpoints.Small])
      .pipe(map((result) => result.matches)),
    { initialValue: false },
  );

  readonly year = new Date().getFullYear();

  // The "Administration" item only appears for an ADMIN (the role comes inside the token)
  readonly links = computed(() =>
    this.auth.isAdmin()
      ? [...this.baseLinks, { path: '/admin', icon: 'admin_panel_settings', label: 'nav.admin' }]
      : this.baseLinks,
  );

  private readonly baseLinks = [
    { path: '/dashboard', icon: 'dashboard', label: 'nav.dashboard' },
    { path: '/expenses', icon: 'shopping_cart', label: 'nav.expenses' },
    { path: '/incomes', icon: 'payments', label: 'nav.incomes' },
    { path: '/budgets', icon: 'account_balance_wallet', label: 'nav.budgets' },
    { path: '/goals', icon: 'savings', label: 'nav.goals' },
    { path: '/challenges', icon: 'emoji_events', label: 'nav.challenges' },
    { path: '/learn', icon: 'school', label: 'nav.learn' },
    { path: '/categories', icon: 'category', label: 'nav.categories' },
    { path: '/merchants', icon: 'storefront', label: 'nav.merchants' },
    { path: '/notifications', icon: 'notifications', label: 'nav.notifications' },
  ];

  ngOnInit(): void {
    // Once logged in: who am I (GET /usuarios/yo) + categories and merchants for the selects
    this.auth.loadCurrentUser().subscribe({ error: () => {} });
    this.lookups.refresh();
    // Bell counter: loaded now and again on every page change (new alerts appear without reloading)
    this.notifications.refresh();
    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.notifications.refresh());
  }
}
