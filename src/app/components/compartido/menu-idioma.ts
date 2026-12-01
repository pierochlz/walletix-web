import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { IdiomaService, Idioma } from '../../services/idioma.service';
import { TraducirPipe } from '../../i18n/traducir.pipe';

// Button to switch between English (en-US) and Spanish (es-419)
@Component({
  selector: 'app-menu-idioma',
  imports: [MatButtonModule, MatIconModule, MatMenuModule, TraducirPipe],
  template: `
    <button mat-button [matMenuTriggerFor]="menu" [attr.aria-label]="'app.language' | t">
      <mat-icon aria-hidden="true">translate</mat-icon>
      {{ i18n.lang() === 'es' ? 'ES' : 'EN' }}
    </button>
    <mat-menu #menu="matMenu">
      @for (option of languages; track option.code) {
        <button mat-menu-item (click)="i18n.setLang(option.code)" [attr.lang]="option.locale"
                [attr.aria-current]="i18n.lang() === option.code">
          {{ option.name }}
        </button>
      }
    </mat-menu>
  `,
})
export class MenuIdioma {
  readonly i18n = inject(IdiomaService);
  readonly languages: { code: Idioma; locale: string; name: string }[] = [
    { code: 'en', locale: 'en-US', name: 'English (US)' },
    { code: 'es', locale: 'es-419', name: 'Español (Latinoamérica)' },
  ];
}
