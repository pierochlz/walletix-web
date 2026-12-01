import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { TraducirPipe } from '../../i18n/traducir.pipe';
import { MenuIdioma } from '../compartido/menu-idioma';
import { MenuTema } from '../compartido/menu-tema';

// Frame for the public pages (login, register): logo, language switch, content and footer
@Component({
  selector: 'app-marco-autenticacion',
  imports: [RouterLink, MatButtonModule, MatIconModule, TraducirPipe, MenuIdioma, MenuTema],
  template: `
    <a class="skip-link" href="#main">{{ 'app.skip' | t }}</a>
    <header class="auth-top">
      <a routerLink="/" class="brand" aria-label="Walletix">
        <mat-icon aria-hidden="true">account_balance_wallet</mat-icon> Walletix
      </a>
      <div class="auth-actions">
        <app-menu-tema />
        <app-menu-idioma />
      </div>
    </header>
    <main id="main" class="auth-main" tabindex="-1">
      <ng-content />
    </main>
    <footer class="app-footer">
      <span>© {{ year }} {{ 'app.rights' | t }}</span>
      <a routerLink="/terms">{{ 'app.terms' | t }}</a>
    </footer>
  `,
  styleUrl: './autenticacion.css',
})
export class MarcoAutenticacion {
  readonly year = new Date().getFullYear();
}
