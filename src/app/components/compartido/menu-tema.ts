import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TraducirPipe } from '../../i18n/traducir.pipe';
import { TEMAS, iconoTema, TemaService } from '../../services/tema.service';

// US37: quick switch between light, dark and system theme (next to the language button)
@Component({
  selector: 'app-menu-tema',
  imports: [MatButtonModule, MatIconModule, MatMenuModule, MatTooltipModule, TraducirPipe],
  template: `
    <button mat-icon-button [matMenuTriggerFor]="menu" [matTooltip]="'theme.title' | t"
            [attr.aria-label]="('theme.title' | t) + ': ' + ('theme.' + themes.theme() | t)">
      <mat-icon aria-hidden="true">{{ icon(themes.theme()) }}</mat-icon>
    </button>
    <mat-menu #menu="matMenu">
      @for (option of options; track option) {
        <button mat-menu-item (click)="themes.setTheme(option)" [attr.aria-current]="themes.theme() === option">
          <mat-icon aria-hidden="true">{{ icon(option) }}</mat-icon>{{ 'theme.' + option | t }}
        </button>
      }
    </mat-menu>
  `,
})
export class MenuTema {
  readonly themes = inject(TemaService);
  readonly options = TEMAS;
  readonly icon = iconoTema;
}
